import { useState } from 'react';

const STORAGE_KEY = 'admin_rows_per_page';
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 1000;

const isValidPageSize = (value) => (
  Number.isInteger(value) && value >= MIN_PAGE_SIZE && value <= MAX_PAGE_SIZE
);

const readStoredPageSize = (defaultPageSize) => {
  try {
    const storedValue = Number(window.localStorage.getItem(STORAGE_KEY));
    return isValidPageSize(storedValue) ? storedValue : defaultPageSize;
  } catch (error) {
    console.warn('Unable to read the saved admin page size:', error);
    return defaultPageSize;
  }
};

export default function useAdminPageSize(defaultPageSize) {
  const [pageSize, setPageSize] = useState(() => (
    typeof window === 'undefined' ? defaultPageSize : readStoredPageSize(defaultPageSize)
  ));

  const updatePageSize = (value) => {
    if (!isValidPageSize(value)) return;
    setPageSize(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch (error) {
      console.warn('Unable to save the admin page size preference:', error);
    }
  };

  return [pageSize, updatePageSize];
}
