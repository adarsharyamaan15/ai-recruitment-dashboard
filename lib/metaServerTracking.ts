import crypto from "crypto";

type UserDataInput = {
  email?: string | null;
  phone?: string | null;
  externalId?: string | null;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
};

type CustomDataInput = Record<string, unknown>;

type ServerEventOptions = {
  eventName: string;
  eventId?: string;
  eventTime?: number;
  userData?: UserDataInput;
  customData?: CustomDataInput;
  sourceUrl?: string;
};

const ACCESS_TOKEN = process.env.META_CONVERSIONS_ACCESS_TOKEN;
const PIXEL_ID = process.env.META_PIXEL_ID;
const API_VERSION = "v19.0";

function isServerTrackingEnabled(): boolean {
  return Boolean(
    ACCESS_TOKEN && PIXEL_ID
  );
}

export function hashSha256(value: string): string {
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");
}

function buildUserData(input?: UserDataInput): Record<string, unknown> | undefined {
  if (!input) return undefined;

  const userData: Record<string, unknown> = {};

  if (input.email) {
    userData.em = [hashSha256(input.email)];
  }
  if (input.phone) {
    userData.ph = [hashSha256(input.phone)];
  }
  if (input.externalId) {
    userData.external_id = [hashSha256(input.externalId)];
  }
  if (input.clientIpAddress) {
    userData.client_ip_address = input.clientIpAddress;
  }
  if (input.clientUserAgent) {
    userData.client_user_agent = input.clientUserAgent;
  }

  return Object.keys(userData).length > 0 ? userData : undefined;
}

export async function sendServerEvent(options: ServerEventOptions): Promise<void> {
  if (!isServerTrackingEnabled()) return;

  const eventTimeSeconds =
    options.eventTime ?? Math.floor(Date.now() / 1000);

  const body = {
    data: [
      {
        event_name: options.eventName,
        event_time: eventTimeSeconds,
        event_id: options.eventId,
        event_source_url: options.sourceUrl,
        action_source: "website",
        user_data: buildUserData(options.userData),
        custom_data: options.customData,
      },
    ],
  };

  try {
    const url = `https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events?access_token=${ACCESS_TOKEN}`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
       
      console.error(
        "[MetaConversions] Failed to send event",
        res.status,
        text,
      );
    }
  } catch (error) {
     
    console.error("[MetaConversions] Error sending event", error);
  }
}

export async function trackServerSignup(params: {
  role: "CONSUMER" | "PROVIDER" | "ADMIN";
  email?: string | null;
  phone?: string | null;
  source?: string;
  eventId?: string;
  sourceUrl?: string;
}): Promise<void> {
  await sendServerEvent({
    eventName: "CompleteRegistration",
    eventId: params.eventId,
    sourceUrl: params.sourceUrl,
    userData: {
      email: params.email,
      phone: params.phone,
    },
    customData: {
      role: params.role,
      source: params.source,
    },
  });
}

export async function trackServerLogin(params: {
  email?: string | null;
  role?: string | null;
  eventId?: string;
  sourceUrl?: string;
}): Promise<void> {
  await sendServerEvent({
    eventName: "Login",
    eventId: params.eventId,
    sourceUrl: params.sourceUrl,
    userData: {
      email: params.email ?? undefined,
    },
    customData: {
      role: params.role,
    },
  });
}

export async function trackServerIntakeLead(params: {
  email?: string | null;
  role?: string | null;
  projectType?: string;
  budget?: string | number | null;
  source?: string;
  eventId?: string;
  sourceUrl?: string;
}): Promise<void> {
  await sendServerEvent({
    eventName: "Lead",
    eventId: params.eventId,
    sourceUrl: params.sourceUrl,
    userData: {
      email: params.email ?? undefined,
    },
    customData: {
      role: params.role,
      projectType: params.projectType,
      budget: params.budget,
      source: params.source,
    },
  });
}

