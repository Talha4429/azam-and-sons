"use server";

import nodemailer from "nodemailer";
import { products } from "@/content/products";

export type InquiryValues = {
  name: string;
  company: string;
  phone: string;
  email: string;
  product: string;
  message: string;
};

export type InquiryErrors = Partial<Record<keyof InquiryValues, string>>;

export type InquiryState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: InquiryErrors;
  values?: InquiryValues;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendInquiry(
  _prevState: InquiryState,
  formData: FormData
): Promise<InquiryState> {
  const website = String(formData.get("website") ?? "").trim();
  if (website) {
    return {
      status: "success",
      message: "Thank you for your inquiry. We will get back to you soon.",
    };
  }

  const values: InquiryValues = {
    name: String(formData.get("name") ?? "").trim(),
    company: String(formData.get("company") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    product: String(formData.get("product") ?? "").trim(),
    message: String(formData.get("message") ?? "").trim(),
  };

  const errors: InquiryErrors = {};

  if (!values.name) {
    errors.name = "Please enter your name.";
  } else if (values.name.length > 100) {
    errors.name = "Name must be 100 characters or fewer.";
  }

  if (values.company.length > 120) {
    errors.company = "Company name must be 120 characters or fewer.";
  }

  if (!values.phone) {
    errors.phone = "Please enter your phone number.";
  } else if (values.phone.length > 40) {
    errors.phone = "Phone number must be 40 characters or fewer.";
  }

  if (!values.email) {
    errors.email = "Please enter your email address.";
  } else if (values.email.length > 120) {
    errors.email = "Email must be 120 characters or fewer.";
  } else if (!EMAIL_REGEX.test(values.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (values.product.length > 100) {
    errors.product = "Selected product is invalid.";
  }

  if (!values.message) {
    errors.message = "Please enter your message.";
  } else if (values.message.length > 2000) {
    errors.message = "Message must be 2000 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return {
      status: "error",
      message: "Please check the fields below and try again.",
      errors,
      values,
    };
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const inquiryTo = process.env.INQUIRY_TO;

  if (!smtpUser || !smtpPass || !inquiryTo) {
    console.error("Missing SMTP_USER, SMTP_PASS, or INQUIRY_TO environment variable.");
    return {
      status: "error",
      message: "Email service is not configured right now. Please call or WhatsApp us directly.",
      values,
    };
  }

  const matchedProduct = products.find((item) => item.slug === values.product);
  const productLabel = matchedProduct
    ? matchedProduct.name
    : values.product || "Not specified";

  const textBody = [
    `Name: ${values.name}`,
    `Company: ${values.company || "-"}`,
    `Phone: ${values.phone}`,
    `Email: ${values.email}`,
    `Product of interest: ${productLabel}`,
    "",
    "Message:",
    values.message,
  ].join("\n");

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: smtpUser,
      to: inquiryTo,
      replyTo: values.email,
      subject: `Website inquiry from ${values.name}`,
      text: textBody,
    });

    return {
      status: "success",
      message: "Thank you for your inquiry. We will get back to you soon.",
    };
  } catch (error) {
    const err = error as { message?: string; code?: string };
    console.error("Failed to send inquiry email:", {
      message: err?.message ?? String(error),
      code: err?.code,
    });
    return {
      status: "error",
      message:
        "We couldn't send your message right now. Please try again, or call or WhatsApp us directly.",
      values,
    };
  }
}
