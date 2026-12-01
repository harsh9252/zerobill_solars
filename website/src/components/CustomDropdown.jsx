// CommonDropdown.jsx
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X, Check } from "lucide-react";

export default function CommonDropdown({
  options = [],
  value = undefined, // controlled value (label or id depending on valueBy)
  onChange = undefined,
  valueBy = "label", // "label" | "id"
  placeholder = "Select an option",
  id = undefined,
  name = undefined,
  className = "",
  className2 = "",
  disabled = false,
  searchable = false,
  allowCustomInput = false,
  enableScroll = undefined,
  maxHeight = 240,
  onCreate = undefined,
  showAddOption = false,
  addOptionLabel = "+ Add New",
  liveSearch = false,
  searchPlaceholder = "Search language...",
  customInputLabel = "Enter custom value",
  customInputPlaceholder = "Type here...",
  isClearable = false,
}) {
  const isControlled = value !== undefined;
  const [isOpen, setIsOpen] = useState(false);
  const [internalValue, setInternalValue] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [customInput, setCustomInput] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [menuStyle, setMenuStyle] = useState({});

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const menuRef = useRef(null);
  const justSelectedRef = useRef(false);

  const useScroll = typeof enableScroll === "boolean" ? enableScroll : options.length > 8;

  // Filter options based on search query
  const filteredOptions = (liveSearch || searchable) && searchQuery.trim()
    ? options.filter((opt) => {
        const query = searchQuery.trim().toLowerCase();
        const label = (opt?.label || "").toLowerCase();
        const optId = (opt?.id || "").toLowerCase();
        return label.includes(query) || optId.includes(query);
      })
    : options;

  // resolve selected key & option
  const selectedKey = isControlled ? value : internalValue;
  const selectedOption = options.find((opt) =>
    valueBy === "id"
      ? opt.id === selectedKey || (selectedKey === "en-US" && opt.id === "en") || (selectedKey === "en" && opt.id === "en-US")
      : opt.label === selectedKey
  );

  // Value shown in the input
  const displayValue = isTyping
    ? searchQuery
    : selectedOption
    ? selectedOption.label
    : selectedKey || "";

  // Update menu position relative to input/container
  const updateMenuPosition = () => {
    const el = containerRef.current || inputRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const menuHeight = useScroll ? maxHeight : "auto";
      const estimatedMenuHeight = typeof menuHeight === "number" ? menuHeight : 200;

      // Calculate left position with bounds checking
      let left = rect.left;
      if (left + rect.width > viewportWidth - 8) {
        left = Math.max(8, viewportWidth - rect.width - 8);
      }

      // Calculate top position with bounds checking
      let top = rect.bottom + 4;
      const bottomEdge = rect.bottom + estimatedMenuHeight + 8;
      if (bottomEdge > viewportHeight && rect.top - estimatedMenuHeight > 8) {
        // Open upwards if there's more space above
        top = rect.top - estimatedMenuHeight - 4;
      }

      setMenuStyle({
        position: "fixed",
        top: `${top}px`,
        left: `${left}px`,
        width: `${rect.width}px`,
        zIndex: 100001,
      });
    }
  };

  const handleSelectOption = (opt) => {
    justSelectedRef.current = true;
    if (isControlled) {
      onChange?.(opt);
    } else {
      setInternalValue(valueBy === "id" ? opt.id : opt.label);
      onChange?.(opt);
    }
    setIsOpen(false);
    setIsTyping(false);
    setSearchQuery("");
    setShowCustomInput(false);
    setCustomInput("");
    inputRef.current?.blur();
    setTimeout(() => {
      justSelectedRef.current = false;
    }, 200);
  };

  const handleInputFocus = (e) => {
    if (disabled || justSelectedRef.current) return;
    setIsOpen(true);
    updateMenuPosition();
    if ((liveSearch || searchable) && e.target && e.target.select) {
      e.target.select();
    }
  };

  const handleInputChange = (e) => {
    if (disabled) return;
    setIsTyping(true);
    setSearchQuery(e.target.value);
    setIsOpen(true);
    updateMenuPosition();
  };

  const handleChevronClick = (e) => {
    e.stopPropagation();
    if (disabled) return;
    if (isOpen) {
      setIsOpen(false);
      setIsTyping(false);
      setSearchQuery("");
    } else {
      setIsOpen(true);
      updateMenuPosition();
      if ((liveSearch || searchable) && inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSearchQuery("");
    setIsTyping(false);
    if (isClearable) {
      if (isControlled) {
        onChange?.({ label: "", id: "", value: "" });
      } else {
        setInternalValue("");
        onChange?.({ label: "", id: "", value: "" });
      }
    }
    inputRef.current?.focus();
  };

  // Keyboard and outside click handling
  useEffect(() => {
    function onDocClick(e) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        containerRef.current &&
        !containerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
        setIsTyping(false);
        setSearchQuery("");
        setHighlightIndex(-1);
      }
    }

    function onKeyDown(e) {
      if (disabled) return;
      if (showCustomInput) return;

      if (!isOpen) {
        if ((e.key === "ArrowDown" || e.key === " ") && document.activeElement === inputRef.current) {
          e.preventDefault();
          setIsOpen(true);
          updateMenuPosition();
          setHighlightIndex(0);
        }
        return;
      }

      if (e.key === "Escape") {
        setIsOpen(false);
        setIsTyping(false);
        setSearchQuery("");
        setHighlightIndex(-1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightIndex((i) => {
          const next = i + 1;
          return next >= filteredOptions.length ? 0 : next;
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightIndex((i) => {
          const prev = i - 1;
          return prev < 0 ? filteredOptions.length - 1 : prev;
        });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (highlightIndex >= 0 && highlightIndex < filteredOptions.length) {
          handleSelectOption(filteredOptions[highlightIndex]);
        }
      }
    }

    function handleScroll(e) {
      if (isOpen && menuRef.current) {
        if (menuRef.current.contains(e.target) || (e.target.closest && e.target.closest(".dropdown-menu-portal"))) {
          return;
        }
        updateMenuPosition();
      }
    }

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("touchstart", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", updateMenuPosition);

    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("touchstart", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", updateMenuPosition);
    };
  }, [isOpen, highlightIndex, filteredOptions, disabled, showCustomInput]);

  // When open or options change, set highlight
  useEffect(() => {
    if (isOpen) {
      if (searchQuery.trim()) {
        setHighlightIndex(0);
      } else {
        const idx = options.findIndex(
          (opt) => (valueBy === "id" ? opt.id === selectedKey : opt.label === selectedKey)
        );
        setHighlightIndex(idx >= 0 ? idx : 0);
      }

      if (useScroll && menuRef.current) {
        setTimeout(() => {
          const el = menuRef.current?.querySelector("[data-highlight='true']");
          if (el?.scrollIntoView) el.scrollIntoView({ block: "nearest" });
        }, 0);
      }
    } else {
      setHighlightIndex(-1);
    }
  }, [isOpen, filteredOptions.length, selectedKey, valueBy, useScroll, searchQuery]);

  const menuContent = (
    <div
      ref={menuRef}
      role="menu"
      aria-labelledby={id}
      className="dropdown-menu-portal notranslate shadow-2xl border !border-[#E02C37]/40 rounded-[8px] bg-white"
      style={{
        ...menuStyle,
        backgroundColor: "#ffffff",
        borderRadius: "8px",
        border: "1px solid rgba(224, 44, 55, 0.4)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
        marginTop: "4px",
        maxHeight: useScroll ? `${maxHeight}px` : "auto",
        overflowY: useScroll ? "auto" : "visible",
        overflowX: "hidden",
        maxWidth: "calc(100vw - 16px)",
        WebkitOverflowScrolling: "touch",
        padding: "4px 0",
      }}
    >
      {allowCustomInput && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setShowCustomInput(true);
            setIsOpen(false);
            setCustomInput(selectedKey || "");
          }}
          className="w-full px-3 py-2 text-left flex items-center gap-2 transition-all duration-150 bg-red-50 hover:bg-red-100 font-medium text-[#E02C37] border-b !border-[#E02C37]/20 cursor-pointer"
        >
          <span className="text-xs font-semibold">{customInputLabel}</span>
        </div>
      )}

      {filteredOptions.map((option, index) => {
        const isSelected =
          selectedOption &&
          (valueBy === "id" ? option.id === selectedOption.id : option.label === selectedOption.label);
        const isHighlighted = index === highlightIndex;

        return (
          <div
            key={option.id ?? option.label}
            role="menuitem"
            tabIndex={0}
            data-highlight={isHighlighted ? "true" : undefined}
            onMouseEnter={() => setHighlightIndex(index)}
            onClick={() => handleSelectOption(option)}
            className="dropdown-item w-full text-left flex items-center justify-between transition-colors notranslate select-none"
            style={{
              padding: "7px 10px",
              width: "100%",
              boxSizing: "border-box",
              border: "none",
              fontSize: "12.5px",
              fontWeight: isSelected ? "600" : "400",
              color: isSelected ? "#ffffff" : isHighlighted ? "#E02C37" : "#374151",
              backgroundColor: isSelected
                ? "#E02C37"
                : isHighlighted
                ? "rgba(224, 44, 55, 0.08)"
                : "transparent",
              cursor: "pointer",
            }}
          >
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1 }}>
              {option.label}
            </span>
            {isSelected && <Check size={14} className="flex-shrink-0 text-white ml-2" />}
          </div>
        );
      })}

      {filteredOptions.length === 0 && (
        <div style={{ padding: "14px 12px", textAlign: "center", fontSize: "12px", color: "#9ca3af" }}>
          No matching options found
        </div>
      )}

      {showAddOption && onCreate && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            setIsOpen(false);
            onCreate();
          }}
          className="w-full px-3 py-2 text-left flex items-center gap-2 transition-all duration-150 bg-[#E02C37]/10 hover:bg-[#E02C37]/20 font-semibold text-[#E02C37] border-t !border-[#E02C37]/20 cursor-pointer"
        >
          <span className="text-xs font-bold">+</span>
          <span className="text-xs font-semibold">{addOptionLabel}</span>
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      style={{ position: "relative" }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          width: "100%",
        }}
      >
        <input
          id={id}
          name={name}
          ref={inputRef}
          type="text"
          readOnly={!(liveSearch || searchable) || disabled}
          disabled={disabled}
          value={displayValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onClick={handleInputFocus}
          placeholder={placeholder || searchPlaceholder}
          className={`w-full text-xs md:text-sm transition-all duration-200 bg-white text-gray-800 border !border-[#E02C37]/40 hover:!border-red-400 focus:!border-[#E02C37]/40 focus:ring-1 focus:ring-red-400 focus:outline-none notranslate rounded-[7px] ${
            disabled ? "cursor-not-allowed bg-gray-100" : (liveSearch || searchable) ? "cursor-text" : "cursor-pointer"
          }`}
          style={{
            height: "33px",
            width: "100%",
            paddingLeft: "10px",
            paddingRight: (isTyping || searchQuery || (isClearable && selectedKey)) ? "46px" : "28px",
            fontSize: "12.5px",
            fontWeight: "500",
            border: "1px solid rgba(224, 44, 55, 0.4)",
            borderRadius: "7px",
            outline: "none",
            boxSizing: "border-box",
            color: "#1f2937",
            backgroundColor: disabled ? "#f9fafb" : "#ffffff",
          }}
        />

        <div
          style={{
            position: "absolute",
            right: "6px",
            top: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            gap: "2px",
            pointerEvents: "none",
          }}
        >
          {(isTyping || searchQuery || (isClearable && selectedKey)) && !disabled && (
            <div
              role="button"
              tabIndex={0}
              onClick={handleClear}
              style={{
                width: "20px",
                height: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                borderRadius: "4px",
                color: "#9ca3af",
                background: "transparent",
                pointerEvents: "auto",
              }}
              className="hover:text-[#E02C37] hover:bg-red-50 transition-colors"
              title="Clear"
            >
              <X size={13} />
            </div>
          )}
          <div
            role="button"
            tabIndex={-1}
            onClick={handleChevronClick}
            style={{
              width: "22px",
              height: "22px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: disabled ? "not-allowed" : "pointer",
              borderRadius: "4px",
              color: "#9ca3af",
              background: "transparent",
              pointerEvents: "auto",
            }}
            className="hover:text-gray-600 transition-colors"
          >
            <ChevronDown
              size={15}
              className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </div>
        </div>
      </div>

      {isOpen && !disabled && createPortal(menuContent, document.body)}

      {showCustomInput && !disabled && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-2xl border !border-[#E02C37]/40 z-50 p-3">
          <div className="space-y-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {customInputLabel}:
              </label>
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (customInput.trim()) {
                      const customOption = { label: customInput.trim(), value: customInput.trim() };
                      if (isControlled) onChange?.(customOption);
                      else setInternalValue(customInput.trim());
                    }
                    setShowCustomInput(false);
                    setCustomInput("");
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setShowCustomInput(false);
                    setCustomInput("");
                  }
                }}
                placeholder={customInputPlaceholder}
                className="w-full px-2.5 py-1.5 border !border-[#E02C37]/40 rounded-[7px] text-xs focus:border-[#E02C37] focus:ring-1 focus:ring-red-400 focus:outline-none"
                autoFocus
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowCustomInput(false);
                  setCustomInput("");
                }}
                style={{
                  padding: "4px 10px",
                  fontSize: "12px",
                  borderRadius: "7px",
                  border: "1px solid rgba(224, 44, 55, 0.4)",
                  background: "transparent",
                  color: "#374151",
                  cursor: "pointer",
                }}
                className="hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (customInput.trim()) {
                    const customOption = { label: customInput.trim(), value: customInput.trim() };
                    if (isControlled) onChange?.(customOption);
                    else setInternalValue(customInput.trim());
                  }
                  setShowCustomInput(false);
                  setCustomInput("");
                }}
                disabled={!customInput.trim()}
                style={{
                  padding: "4px 12px",
                  fontSize: "12px",
                  borderRadius: "7px",
                  border: "none",
                  backgroundColor: "#E02C37",
                  color: "#ffffff",
                  cursor: "pointer",
                }}
                className="hover:bg-[#c81630] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
