
"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@heroui/react";
import Swal from "sweetalert2";
import {
    X,
    MapPin,
    Upload,
    Loader2,
    Pencil,
    ExternalLink,
} from "lucide-react";
import { createCompany } from "@/lib/actions/companies";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const industries = [
    "Technology",
    "Software & IT Services",
    "Design & Creative",
    "Marketing & Advertising",
    "Finance & Banking",
    "Healthcare",
    "Education",
    "E-commerce & Retail",
    "Manufacturing",
    "Construction",
    "Telecommunications",
    "Media & Entertainment",
    "Consulting",
    "Other",
];

const employeeRanges = [
    "1-10 employees",
    "11-50 employees",
    "51-200 employees",
    "201-500 employees",
    "501-1,000 employees",
    "1,001-5,000 employees",
    "5,001-10,000 employees",
    "10,000+ employees",
];

const emptyForm = {
    companyName: "",
    industry: "",
    websiteUrl: "",
    location: "",
    employeeCount: "",
    logo: "",
    description: "",
};

const pageVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.45,
            ease: "easeOut",
        },
    },
};

// --------------------------------------------------
// Information Item
// --------------------------------------------------

function InfoItem({ label, value, link = false }) {
    return (
        <div className="min-w-0">
            <p className="mb-2 text-xs text-gray-500">
                {label}
            </p>

            {link && value ? (
                <a
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 break-all text-sm text-violet-400 transition hover:text-violet-300"
                >
                    {value}
                    <ExternalLink size={13} className="shrink-0" />
                </a>
            ) : (
                <p className="break-words text-sm text-gray-200">
                    {value || "Not provided"}
                </p>
            )}
        </div>
    );
}

// --------------------------------------------------
// Select Field
// --------------------------------------------------

function SelectField({
    label,
    name,
    value,
    options,
    placeholder,
    onChange,
}) {
    return (
        <div className="min-w-0">
            <label
                htmlFor={name}
                className="mb-[7px] block text-[12px] font-medium text-[#E2E2E5]"
            >
                {label}
            </label>

            <div className="relative">
                <select
                    id={name}
                    name={name}
                    value={value}
                    onChange={onChange}
                    required
                    className="h-[35px] w-full appearance-none rounded-[7px] border border-[#303033] bg-[#222224] px-3.5 pr-9 text-[11px] text-white outline-none transition focus:border-[#66666C]"
                >
                    <option value="" disabled>
                        {placeholder}
                    </option>

                    {options.map((option) => (
                        <option
                            key={option}
                            value={option}
                            className="bg-[#222224] text-white"
                        >
                            {option}
                        </option>
                    ))}
                </select>

                <span className="pointer-events-none absolute right-3 top-1/2 h-[7px] w-[7px] -translate-y-[65%] rotate-45 border-b border-r border-[#8A8A91]" />
            </div>
        </div>
    );
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function CompanyProfile({
    recruiter,
    recruiterCompany,
}) {
    // Initialize company using server-side data
    // const [company, setCompany] = useState(
    //     recruiterCompany || null
    // );

    const [company, setCompany] = useState(() => {
        if (!recruiterCompany) return null;

        // Empty object হলে company registered নয়
        if (
            typeof recruiterCompany === "object" &&
            !Array.isArray(recruiterCompany) &&
            Object.keys(recruiterCompany).length === 0
        ) {
            return null;
        }

        // Company data না থাকলে registered নয়
        if (
            !recruiterCompany.companyName ||
            !recruiterCompany.recruiterId
        ) {
            return null;
        }

        return recruiterCompany;
    });

    const [formData, setFormData] = useState(emptyForm);

    const [modalOpen, setModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef(null);

    console.log("Recruiter ID:", recruiter?.id);
    console.log("Recruiter Company:", recruiterCompany);

    // --------------------------------------------------
    // Open Registration Modal
    // --------------------------------------------------

    function openRegisterModal() {
        setIsEditing(false);
        setFormData({ ...emptyForm });
        setModalOpen(true);
    }

    // --------------------------------------------------
    // Open Edit Modal
    // --------------------------------------------------

    function openEditModal() {
        if (!company) return;

        setIsEditing(true);

        const newCompanyData = {
            companyName: company.companyName || "",
            industry: company.industry || "",
            websiteUrl: company.websiteUrl || "",
            location: company.location || "",
            employeeCount: company.employeeCount || "",
            logo: company.logo || "",
            description: company.description || "",
        };

        setFormData(newCompanyData);
        setModalOpen(true);
    }

    // --------------------------------------------------
    // Close Modal
    // --------------------------------------------------

    function closeModal() {
        if (isSubmitting || isUploading) return;

        setModalOpen(false);
    }

    // --------------------------------------------------
    // Handle Input Changes
    // --------------------------------------------------

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    // --------------------------------------------------
    // ImgBB Direct Client-side Upload
    // --------------------------------------------------

    async function handleLogoChange(e) {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            await Swal.fire({
                icon: "error",
                title: "Invalid image",
                text: "Please upload a JPG, PNG or WEBP image.",
                background: "#202023",
                color: "#ffffff",
                confirmButtonColor: "#7c3aed",
            });

            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            await Swal.fire({
                icon: "error",
                title: "Image too large",
                text: "Your company logo must be smaller than 5 MB.",
                background: "#202023",
                color: "#ffffff",
                confirmButtonColor: "#7c3aed",
            });

            e.target.value = "";
            return;
        }

        try {
            setIsUploading(true);

            const uploadData = new FormData();
            uploadData.append("image", file);

            const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;

            if (!apiKey) {
                throw new Error(
                    "ImgBB API key is missing. Check your environment variables."
                );
            }

            const response = await fetch(
                `https://api.imgbb.com/1/upload?key=${apiKey}`,
                {
                    method: "POST",
                    body: uploadData,
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.error?.message || "ImgBB upload failed."
                );
            }

            setFormData((previous) => ({
                ...previous,
                logo: data.data.url,
            }));

            await Swal.fire({
                toast: true,
                position: "top-end",
                icon: "success",
                title: "Logo uploaded successfully!",
                showConfirmButton: false,
                timer: 2000,
                background: "#202023",
                color: "#ffffff",
            });

        } catch (error) {
            console.error("ImgBB upload error:", error);

            await Swal.fire({
                icon: "error",
                title: "Upload failed",
                text: error.message || "Unable to upload your logo.",
                background: "#202023",
                color: "#ffffff",
                confirmButtonColor: "#7c3aed",
            });

        } finally {
            setIsUploading(false);
            e.target.value = "";
        }
    }

    // --------------------------------------------------
    // Remove Logo
    // --------------------------------------------------

    function removeLogo() {
        setFormData((previous) => ({
            ...previous,
            logo: "",
        }));
    }

    // --------------------------------------------------
    // Form Validation
    // --------------------------------------------------

    function validateForm() {
        if (formData.companyName.trim().length < 2) {
            return "Company name must contain at least 2 characters.";
        }

        if (!formData.industry) {
            return "Please select your company industry.";
        }

        if (!formData.location.trim()) {
            return "Please enter your company location.";
        }

        if (!formData.employeeCount) {
            return "Please select your employee count.";
        }

        if (formData.description.trim().length < 20) {
            return "Description must contain at least 20 characters.";
        }

        if (formData.description.trim().length > 500) {
            return "Description cannot exceed 500 characters.";
        }

        if (
            formData.websiteUrl.trim() &&
            !/^https?:\/\/.+/i.test(formData.websiteUrl.trim())
        ) {
            return "Please enter a valid website URL starting with https:// or http://.";
        }

        return "";
    }

    // --------------------------------------------------
    // Submit Company
    // --------------------------------------------------

    async function handleSubmit(e) {
        e.preventDefault();

        const recruiterId = recruiter?.id;

        console.log("Submitting recruiter ID:", recruiterId);

        if (!recruiterId) {
            await Swal.fire({
                icon: "error",
                title: "Recruiter not found",
                text: "Unable to identify your recruiter account. Please refresh the page and try again.",
                background: "#202023",
                color: "#ffffff",
                confirmButtonColor: "#7c3aed",
            });

            return;
        }

        if (isUploading) return;

        const validationError = validateForm();

        if (validationError) {
            await Swal.fire({
                icon: "error",
                title: "Check your information",
                text: validationError,
                background: "#202023",
                color: "#ffffff",
                confirmButtonColor: "#7c3aed",
            });

            return;
        }

        try {
            setIsSubmitting(true);

            const newCompanyData = {
                ...formData,
                companyName: formData.companyName.trim(),
                websiteUrl: formData.websiteUrl.trim(),
                location: formData.location.trim(),
                description: formData.description.trim(),
                recruiterId: recruiterId,
            };

            console.log(
                "Company submission data:",
                newCompanyData
            );

            const payload = await createCompany(newCompanyData);

            console.log("Company API response:", payload);

            if (!payload || payload.success === false) {
                throw new Error(
                    payload?.message || "Submission failed."
                );
            }

            // Update local company state without another GET request.
            const now = new Date().toISOString();

            const returnedCompany =
                payload.company ||
                payload.data?.company ||
                payload.data ||
                null;

            const updatedCompany = {
                ...company,
                ...newCompanyData,
                ...(returnedCompany &&
                    typeof returnedCompany === "object"
                    ? returnedCompany
                    : {}),
                _id:
                    returnedCompany?._id ||
                    payload.insertedId ||
                    company?._id,
                createdAt:
                    company?.createdAt ||
                    returnedCompany?.createdAt ||
                    now,
                updatedAt:
                    returnedCompany?.updatedAt || now,
            };

            setCompany(updatedCompany);
            setModalOpen(false);

            await Swal.fire({
                icon: "success",
                title: isEditing
                    ? "Company Updated!"
                    : "Company Registered!",
                text: isEditing
                    ? "Your company information has been updated successfully."
                    : "Your company has been registered successfully.",
                confirmButtonText: "Continue",
                confirmButtonColor: "#7c3aed",
                background: "#202023",
                color: "#ffffff",
            });

        } catch (error) {
            console.error("Company submission error:", error);

            await Swal.fire({
                icon: "error",
                title: "Submission Failed",
                text: error.message || "Please try again.",
                confirmButtonText: "Try Again",
                confirmButtonColor: "#7c3aed",
                background: "#202023",
                color: "#ffffff",
            });

        } finally {
            setIsSubmitting(false);
        }
    }

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (
        <div className="min-h-screen p-4 sm:p-6 lg:p-8">
            <motion.div
                variants={pageVariants}
                initial="hidden"
                animate="visible"
                className="mx-auto max-w-5xl"
            >
                {/* Page Header */}

                <div className="mb-7">
                    <h1 className="text-xl font-semibold text-white sm:text-2xl">
                        Company Profile
                    </h1>

                    <p className="mt-2 text-sm text-gray-400">
                        Manage your company information and build trust with potential candidates.
                    </p>
                </div>

                {/* Empty State */}

                {!company ? (
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#171719]">
                        <div className="flex min-h-[480px] flex-col items-center justify-center px-5 py-12 text-center">
                            <div className="relative mb-7 h-48 w-64 sm:h-56 sm:w-72">
                                <Image
                                    src="/images/notregister.png"
                                    alt="Company not registered"
                                    fill
                                    priority
                                    className="object-contain"
                                />
                            </div>

                            <h2 className="text-lg font-semibold text-white sm:text-xl">
                                Company not registered yet
                            </h2>

                            <p className="mt-2 max-w-md text-sm leading-6 text-gray-400">
                                Register your company to build your employer profile, publish job opportunities and connect with talented candidates.
                            </p>

                            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                                <Button
                                    onPress={openRegisterModal}
                                    className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
                                >
                                    Register Your Company
                                </Button>

                                <Button
                                    as="a"
                                    href="/faq"
                                    variant="tertiary"
                                    className="rounded-lg border border-white/10 px-6 py-3 text-sm text-gray-300 hover:bg-white/5"
                                >
                                    View FAQ
                                </Button>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Company Profile */

                    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#171719]">

                        {/* Company Header */}

                        <div className="flex flex-col gap-5 border-b border-white/10 bg-[#202023] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                            <div className="flex items-center gap-4">
                                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#171719]">
                                    {company.logo ? (
                                        <img
                                            src={company.logo}
                                            alt={`${company.companyName} logo`}
                                            className="h-full w-full object-contain p-2"
                                        />
                                    ) : (
                                        <span className="text-2xl font-semibold text-white">
                                            {company.companyName?.charAt(0)}
                                        </span>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <h2 className="truncate text-lg font-semibold text-white">
                                        {company.companyName}
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-400">
                                        {company.industry}
                                    </p>
                                </div>
                            </div>

                            <Button
                                onPress={openEditModal}
                                className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-gray-200"
                            >
                                <Pencil size={14} />
                                Edit Company
                            </Button>
                        </div>

                        {/* Company Details */}

                        <div className="space-y-7 p-5 sm:p-7">
                            <section>
                                <h3 className="mb-4 text-base font-semibold text-white">
                                    Company Information
                                </h3>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <InfoItem
                                        label="Company Name"
                                        value={company.companyName}
                                    />

                                    <InfoItem
                                        label="Industry"
                                        value={company.industry}
                                    />

                                    <InfoItem
                                        label="Location"
                                        value={company.location}
                                    />

                                    <InfoItem
                                        label="Company Size"
                                        value={company.employeeCount}
                                    />

                                    <InfoItem
                                        label="Website"
                                        value={company.websiteUrl}
                                        link
                                    />
                                </div>
                            </section>

                            <div className="border-t border-white/10" />

                            <section>
                                <h3 className="mb-3 text-base font-semibold text-white">
                                    About Company
                                </h3>

                                <p className="whitespace-pre-line text-sm leading-7 text-gray-400">
                                    {company.description}
                                </p>
                            </section>

                            <div className="border-t border-white/10" />

                            <div className="flex flex-wrap justify-between gap-3 text-xs text-gray-500">
                                <span>
                                    Created:{" "}
                                    {company.createdAt
                                        ? new Date(
                                            company.createdAt
                                        ).toLocaleDateString()
                                        : "—"}
                                </span>

                                <span>
                                    Last updated:{" "}
                                    {company.updatedAt
                                        ? new Date(
                                            company.updatedAt
                                        ).toLocaleDateString()
                                        : "—"}
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Registration / Edit Modal */}

            <AnimatePresence>
                {modalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) {
                                closeModal();
                            }
                        }}
                    >
                        <motion.div
                            initial={{
                                opacity: 0,
                                y: 20,
                                scale: 0.98,
                            }}
                            animate={{
                                opacity: 1,
                                y: 0,
                                scale: 1,
                            }}
                            exit={{
                                opacity: 0,
                                y: 15,
                                scale: 0.98,
                            }}
                            transition={{ duration: 0.22 }}
                            className="my-auto flex max-h-[94vh] w-full max-w-[500px] flex-col overflow-hidden rounded-[9px] border border-[#38383A] bg-[#171719] shadow-2xl"
                        >
                            {/* Modal Header */}

                            <div className="flex shrink-0 items-center justify-between border-b border-[#353537] px-5 py-5 sm:px-[22px]">
                                <div>
                                    <h2 className="text-[16px] font-semibold tracking-tight text-white">
                                        {isEditing
                                            ? "Edit Company Profile"
                                            : "Register New Company"}
                                    </h2>

                                    <p className="mt-1 text-[11px] text-[#99999F]">
                                        Enter your business details to start hiring on HireLoop.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={isSubmitting || isUploading}
                                    aria-label="Close modal"
                                    className="ml-3 shrink-0 text-[#A1A1A6] transition hover:text-white disabled:opacity-40"
                                >
                                    <X size={17} strokeWidth={1.7} />
                                </button>
                            </div>

                            {/* Modal Form */}

                            <form
                                onSubmit={handleSubmit}
                                className="flex min-h-0 flex-1 flex-col"
                            >
                                <div className="overflow-y-auto px-5 py-6 sm:px-[22px]">
                                    <div className="grid grid-cols-1 gap-x-[21px] gap-y-[24px] sm:grid-cols-2">

                                        {/* Company Name */}

                                        <div>
                                            <label
                                                htmlFor="companyName"
                                                className="mb-[7px] block text-[12px] font-medium text-[#E2E2E5]"
                                            >
                                                Company Name
                                            </label>

                                            <input
                                                id="companyName"
                                                name="companyName"
                                                type="text"
                                                value={formData.companyName}
                                                onChange={handleChange}
                                                placeholder="e.g. Acme Corp"
                                                required
                                                minLength={2}
                                                maxLength={120}
                                                className="h-[35px] w-full rounded-[7px] border border-[#303033] bg-[#222224] px-3.5 text-[11px] text-white outline-none transition placeholder:text-[#77777E] focus:border-[#66666C]"
                                            />
                                        </div>

                                        {/* Industry */}

                                        <SelectField
                                            label="Industry / Category"
                                            name="industry"
                                            value={formData.industry}
                                            options={industries}
                                            placeholder="Select industry"
                                            onChange={handleChange}
                                        />

                                        {/* Website URL */}

                                        <div>
                                            <label
                                                htmlFor="websiteUrl"
                                                className="mb-[7px] block text-[12px] font-medium text-[#E2E2E5]"
                                            >
                                                Website URL
                                            </label>

                                            <div className="flex h-[35px] overflow-hidden rounded-[7px] border border-[#303033] bg-[#222224] focus-within:border-[#66666C]">
                                                <span className="flex shrink-0 items-center border-r border-[#303033] px-3 text-[10px] text-[#A0A0A5]">
                                                    https://
                                                </span>

                                                <input
                                                    id="websiteUrl"
                                                    name="websiteUrl"
                                                    type="text"
                                                    value={formData.websiteUrl.replace(
                                                        /^https?:\/\//i,
                                                        ""
                                                    )}
                                                    onChange={(e) => {
                                                        const value = e.target.value;

                                                        setFormData(
                                                            (previous) => ({
                                                                ...previous,
                                                                websiteUrl: value
                                                                    ? `https://${value}`
                                                                    : "",
                                                            })
                                                        );
                                                    }}
                                                    placeholder="www.company.com"
                                                    className="min-w-0 flex-1 bg-transparent px-3 text-[11px] text-white outline-none placeholder:text-[#77777E]"
                                                />
                                            </div>
                                        </div>

                                        {/* Location */}

                                        <div>
                                            <label
                                                htmlFor="location"
                                                className="mb-[7px] block text-[12px] font-medium text-[#E2E2E5]"
                                            >
                                                Location
                                            </label>

                                            <div className="flex h-[35px] items-center gap-2.5 rounded-[7px] border border-[#303033] bg-[#222224] px-3 transition focus-within:border-[#66666C]">
                                                <MapPin
                                                    size={15}
                                                    strokeWidth={1.8}
                                                    className="shrink-0 text-[#A3A3A9]"
                                                />

                                                <input
                                                    id="location"
                                                    name="location"
                                                    type="text"
                                                    value={formData.location}
                                                    onChange={handleChange}
                                                    placeholder="City, Country"
                                                    required
                                                    className="min-w-0 flex-1 bg-transparent text-[11px] text-white outline-none placeholder:text-[#77777E]"
                                                />
                                            </div>
                                        </div>

                                        {/* Employee Count */}

                                        <SelectField
                                            label="Employee Count Range"
                                            name="employeeCount"
                                            value={formData.employeeCount}
                                            options={employeeRanges}
                                            placeholder="Select company size"
                                            onChange={handleChange}
                                        />

                                        {/* Company Logo */}

                                        <div>
                                            <label className="mb-[7px] block text-[12px] font-medium text-[#E2E2E5]">
                                                Company Logo
                                            </label>

                                            <div className="flex h-[44px] items-center gap-3">
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp"
                                                    onChange={handleLogoChange}
                                                    className="hidden"
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        fileInputRef.current?.click()
                                                    }
                                                    disabled={isUploading || isSubmitting}
                                                    className="flex h-[44px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-[7px] border border-dashed border-[#4A4A4E] bg-[#242426] text-[#B6B6BB] transition hover:border-[#85858B] hover:bg-[#2B2B2E] disabled:opacity-50"
                                                >
                                                    {isUploading ? (
                                                        <Loader2
                                                            size={17}
                                                            className="animate-spin"
                                                        />
                                                    ) : formData.logo ? (
                                                        <img
                                                            src={formData.logo}
                                                            alt="Company logo"
                                                            className="h-full w-full object-contain p-1"
                                                        />
                                                    ) : (
                                                        <Upload
                                                            size={16}
                                                            strokeWidth={1.8}
                                                        />
                                                    )}
                                                </button>

                                                <div className="min-w-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            fileInputRef.current?.click()
                                                        }
                                                        disabled={isUploading || isSubmitting}
                                                        className="block text-left text-[11px] font-medium text-white transition hover:text-gray-300 disabled:opacity-50"
                                                    >
                                                        {isUploading
                                                            ? "Uploading image..."
                                                            : formData.logo
                                                                ? "Change image"
                                                                : "Upload image"}
                                                    </button>

                                                    <p className="mt-0.5 text-[9px] text-[#88888E]">
                                                        PNG, JPG up to 5MB
                                                    </p>

                                                    {formData.logo && (
                                                        <button
                                                            type="button"
                                                            onClick={removeLogo}
                                                            className="mt-1 text-[9px] text-red-400 hover:text-red-300"
                                                        >
                                                            Remove logo
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Brief Description */}

                                        <div className="sm:col-span-2">
                                            <label
                                                htmlFor="description"
                                                className="mb-[7px] block text-[12px] font-medium text-[#E2E2E5]"
                                            >
                                                Brief Description
                                            </label>

                                            <textarea
                                                id="description"
                                                name="description"
                                                value={formData.description}
                                                onChange={handleChange}
                                                placeholder="Tell us about your company's mission and culture..."
                                                rows={4}
                                                required
                                                minLength={20}
                                                maxLength={500}
                                                className="min-h-[83px] w-full resize-y rounded-[7px] border border-[#303033] bg-[#222224] px-3.5 py-3 text-[11px] leading-5 text-white outline-none transition placeholder:text-[#77777E] focus:border-[#66666C]"
                                            />

                                            <p className="mt-1 text-right text-[10px] text-[#77777E]">
                                                {formData.description.length}/500
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Modal Footer */}

                                <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[#353537] bg-[#202023] px-5 py-[18px] sm:px-[22px]">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        disabled={isSubmitting || isUploading}
                                        className="h-[35px] min-w-[81px] rounded-[6px] border border-[#353537] px-5 text-[11px] font-medium text-[#E0E0E3] transition hover:bg-white/5 disabled:opacity-40"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={isSubmitting || isUploading}
                                        className="inline-flex h-[35px] min-w-[144px] items-center justify-center gap-2 rounded-[6px] bg-white px-5 text-[11px] font-semibold text-[#151515] transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Loader2
                                                    size={14}
                                                    className="animate-spin"
                                                />
                                                Saving...
                                            </>
                                        ) : isEditing ? (
                                            "Save Changes"
                                        ) : (
                                            "Register Company"
                                        )}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
