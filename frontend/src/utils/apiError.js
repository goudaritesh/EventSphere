export function getApiErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  const data = error?.response?.data;
  if (data?.errors?.length) {
    return data.errors[0].message || fallback;
  }
  return data?.message || data?.error || error?.message || fallback;
}
