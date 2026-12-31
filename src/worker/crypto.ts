const encoder = new TextEncoder();

export function base64url(bytes: ArrayBuffer | Uint8Array): string {
	const binary = Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join("");
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64url(value: string): Uint8Array<ArrayBuffer> {
	const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function randomToken(): string {
	return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256(value: string): Promise<string> {
	return base64url(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
	return crypto.subtle.importKey(
		"raw",
		encoder.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign", "verify"],
	);
}

interface Sealed {
	exp: number;
	values: Array<string>;
}

function isSealed(value: unknown): value is Sealed {
	return (
		typeof value === "object" &&
		value !== null &&
		"exp" in value &&
		typeof value.exp === "number" &&
		"values" in value &&
		Array.isArray(value.values) &&
		value.values.every((item) => typeof item === "string")
	);
}

/**
 * Signs values so a cookie can carry them without being tampered with. The purpose is part of
 * the signature, so a cookie made for one job can't be passed off as another.
 */
export async function seal(
	secret: string,
	purpose: string,
	values: Array<string>,
	ttlSeconds: number,
): Promise<string> {
	const sealed: Sealed = { exp: Date.now() + ttlSeconds * 1000, values };
	const body = base64url(encoder.encode(JSON.stringify(sealed)));
	const signature = await crypto.subtle.sign(
		"HMAC",
		await hmacKey(secret),
		encoder.encode(`${purpose}.${body}`),
	);
	return `${body}.${base64url(signature)}`;
}

/** Returns the values, or null if the cookie is missing, expired or has been changed. */
export async function unseal(
	secret: string,
	purpose: string,
	cookie: string | undefined,
): Promise<Array<string> | null> {
	const [body, signature, extra] = cookie?.split(".") ?? [];
	if (!body || !signature || extra !== undefined) {
		return null;
	}
	try {
		const valid = await crypto.subtle.verify(
			"HMAC",
			await hmacKey(secret),
			fromBase64url(signature),
			encoder.encode(`${purpose}.${body}`),
		);
		if (!valid) {
			return null;
		}
		const sealed: unknown = JSON.parse(new TextDecoder().decode(fromBase64url(body)));
		return isSealed(sealed) && sealed.exp > Date.now() ? sealed.values : null;
	} catch {
		// Malformed base64 or JSON is just an invalid cookie.
		return null;
	}
}
