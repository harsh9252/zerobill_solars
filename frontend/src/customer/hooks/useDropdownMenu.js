import { useState, useRef, useEffect } from 'react';

/**
 * Custom hook for managing dropdown menu state and click-outside behavior
 * Eliminates repetitive state management for multiple dropdown menus
 * 
 * Usage:
 * const { isOpen, setIsOpen, ref } = useDropdownMenu();
 * 
 * Returns object with:
 * - isOpen: boolean
 * - setIsOpen: function to toggle or set state
 * - ref: ref to attach to menu wrapper element
 */
export const useDropdownMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return { isOpen, setIsOpen, ref };
};
