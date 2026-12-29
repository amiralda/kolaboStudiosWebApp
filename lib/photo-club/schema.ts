import { z } from "zod"

/** Waitlist sign-up body. Shared by the API route and its tests. */
export const PhotoClubWaitlistBody = z.object({
  fullName: z.string().trim().min(1, "Please enter your name.").max(100),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter your phone number.")
    .max(20)
    .regex(/^[0-9+().\-\s]+$/, "Please enter a valid phone number."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  preferredDay: z.enum(["saturday", "sunday", "either"], {
    errorMap: () => ({ message: "Please choose a preferred Club Day." }),
  }),
  referredBy: z.string().trim().max(100).optional().or(z.literal("")),
  source: z.string().regex(/^[a-z0-9_-]{1,30}$/i).optional(),
  contactConsent: z.literal(true, {
    errorMap: () => ({ message: "Please agree to be contacted about the Photo Club." }),
  }),
  // Honeypot: hidden field; people leave it empty.
  company: z.string().max(100).optional(),
})

export type PhotoClubWaitlistInput = z.infer<typeof PhotoClubWaitlistBody>
