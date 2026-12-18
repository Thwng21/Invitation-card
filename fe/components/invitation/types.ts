import type { DesignDocument } from "@/lib/domain/design-document.schema";
import type { StoryDocument } from "@/lib/domain/story-document.schema";
import type { Experience3D } from "@/lib/domain/experience.schema";

export type RsvpQuestion = { id: string; label: string; type: "text" | "choice" | "number"; options?: string[]; required: boolean };
export type Venue = { name: string; address: string; mapUrl?: string; notes?: string };

/** What the public invitation page needs (API: GET /public/invitations/:slug). */
export type InvitationData = {
  slug: string;
  title: string;
  status: "PUBLISHED" | "CLOSED";
  hostName: string;
  eventStartsAt: string | null;
  eventEndsAt: string | null;
  timezone: string;
  venues: Venue[];
  snapshot: { document: DesignDocument; story: StoryDocument | null; assets: Record<string, string> };
  experience: Experience3D | null;
  guest: { name: string; salutation: string; maxCompanions: number } | null;
  rsvp: {
    enabled: boolean;
    open: boolean;
    deadline: string | null;
    questions: RsvpQuestion[];
    maxCompanions: number;
    anonymousAllowed: boolean;
    mine: { status: "ATTENDING" | "DECLINED" | "MAYBE"; companions: number; message: string | null; answers: Record<string, string | number> | null; contact: string | null } | null;
  };
  messages: { id: string; respondentName: string; message: string; updatedAt: string }[];
  allowGuestMessages: boolean;
};

/**
 * How the experience is being shown: a real guest link, the template demo
 * on the marketplace, or the owner's preview (RSVP not recorded).
 */
export type ExperienceMode = { kind: "live"; slug: string; guestToken?: string; passcode?: string } | { kind: "demo" } | { kind: "preview" };
