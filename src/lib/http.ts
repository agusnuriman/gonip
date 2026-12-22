const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID.test(value);
}

/** Semua respons API tidak boleh disimpan cache karena berisi data sesi pengguna. */
export function noStore(status: number, json?: unknown) {
  const body = json === undefined ? null : JSON.stringify(json);
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (body !== null) headers.set("Content-Type", "application/json");
  return new Response(body, { status, headers });
}
