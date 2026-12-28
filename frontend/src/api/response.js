export function unwrapResponse(response) {
  if (response.status === 204 || response.data == null) return null;
  const body = response.data;
  const data = Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body;
  // Spring Page responses use content; workspace lists use the shared items contract.
  if (data && Array.isArray(data.content) && !Array.isArray(data.items)) {
    return { ...data, items: data.content, page: data.number ?? 0 };
  }
  return data;
}
