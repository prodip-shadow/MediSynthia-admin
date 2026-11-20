import React, { useState, useEffect, useCallback, useRef } from "react";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2,
  Upload,
  CheckCircle,
  ChevronDown,
  Plus,
  Pill,
  Bold,
  Italic,
  List,
  ListOrdered,
} from "lucide-react";
import toast from "react-hot-toast";

export const Select = ({
  value,
  onChange,
  options,
  placeholder,
  className = "",
  error,
  disabled,
}) => (
  <div className={`relative ${className}`}>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full h-10 pl-3 pr-8 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] appearance-none focus:outline-none focus:ring-2 focus:ring-[#059669] ${
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
      } ${
        error
          ? "border-[#dc2626] dark:border-[#e5484d]"
          : "border-neutral-900/[0.08] dark:border-white/[0.08]"
      }`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    <ChevronDown
      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b] pointer-events-none"
      strokeWidth={1.5}
    />
  </div>
);

export const ImageUpload = ({
  onImageSelect,
  currentImage,
  loading,
  label = "Product image",
  error,
}) => {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!currentImage) {
      setPreview(null);
    } else if (typeof currentImage === "string") {
      setPreview(
        currentImage.startsWith("http")
          ? currentImage
          : `${API_URL}${currentImage}`
      );
    } else if (currentImage instanceof File) {
      setPreview(URL.createObjectURL(currentImage));
    } else {
      setPreview(null);
    }
  }, [currentImage]);

  const handleFile = (file) => {
    if (file && file.type.startsWith("image/")) {
      onImageSelect(file);
      setPreview(URL.createObjectURL(file));
    } else {
      toast.error("Please select a valid image file");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
        {label} <span className="text-[#dc2626] dark:text-[#e5484d]">*</span>
      </label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border rounded-[12px] p-5 text-center transition-colors duration-150 ${
          preview ? "border-solid" : "border-dashed"
        } ${
          isDragging
            ? "border-[#059669] bg-[#059669]/[0.05]"
            : error
            ? "border-[#dc2626] bg-[#dc2626]/[0.04]"
            : "border-neutral-900/[0.14] dark:border-white/[0.14] bg-[#fafafa] dark:bg-[#141415] hover:border-[#059669]/60"
        }`}
      >
        <input
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files[0])}
          disabled={loading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        {preview ? (
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="max-h-52 mx-auto rounded-[8px] object-contain"
            />
            <div className="absolute top-1 right-1 bg-white dark:bg-[#19191b] rounded-full p-1 border border-neutral-900/[0.08] dark:border-white/[0.08]">
              <CheckCircle
                className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                strokeWidth={1.5}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-6">
            <div className="w-11 h-11 rounded-[10px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center mb-3">
              <Upload
                className={`w-5 h-5 ${
                  isDragging
                    ? "text-[#059669]"
                    : error
                    ? "text-[#dc2626]"
                    : "text-[#737373] dark:text-[#85858b]"
                }`}
                strokeWidth={1.5}
              />
            </div>
            <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
              Drop image here or click to upload
            </p>
            <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-1">
              Supports JPG, PNG, WEBP
            </p>
          </div>
        )}
      </div>
      {error && (
        <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d] mt-1">
          {error}
        </p>
      )}
    </div>
  );
};

export const FormField = ({
  label,
  children,
  required = false,
  className = "",
}) => (
  <div className={className}>
    <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
      {label}{" "}
      {required && (
        <span className="text-[#dc2626] dark:text-[#e5484d]">*</span>
      )}
    </label>
    {children}
  </div>
);

export const Input = ({ error, className = "", ...props }) => (
  <input
    {...props}
    className={`w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669] disabled:opacity-60 disabled:cursor-not-allowed ${
      error
        ? "border-[#dc2626] dark:border-[#e5484d]"
        : "border-neutral-900/[0.08] dark:border-white/[0.08]"
    } ${className}`}
  />
);

export const Textarea = ({ error, className = "", ...props }) => (
  <textarea
    {...props}
    className={`w-full px-3 py-2.5 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] resize-none focus:outline-none focus:ring-2 focus:ring-[#059669] ${
      error
        ? "border-[#dc2626] dark:border-[#e5484d]"
        : "border-neutral-900/[0.08] dark:border-white/[0.08]"
    } ${className}`}
  />
);

const formatText = (text, formatType, textareaRef) => {
  if (!textareaRef.current || !text) return;

  const textarea = textareaRef.current;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = text.substring(start, end);

  let newText = "";
  let cursorPos = start;

  switch (formatType) {
    case "bold":
      newText =
        text.substring(0, start) + `**${selectedText}**` + text.substring(end);
      cursorPos = start + selectedText.length + 4;
      break;
    case "italic":
      newText =
        text.substring(0, start) + `*${selectedText}*` + text.substring(end);
      cursorPos = start + selectedText.length + 2;
      break;
    case "bullet": {
      const lines = selectedText.split("\n");
      const bulletedLines = lines.map((line) =>
        line.trim().startsWith("- ") ? line : `- ${line.trim()}`
      );
      newText =
        text.substring(0, start) +
        bulletedLines.join("\n") +
        text.substring(end);
      cursorPos = start + bulletedLines.join("\n").length;
      break;
    }
    case "numbered": {
      const numLines = selectedText.split("\n");
      let counter = 1;
      const numberedLines = numLines.map((line) => {
        const trimmed = line.replace(/^\d+\.\s*/, "").trim();
        return `${counter++}. ${trimmed}`;
      });
      newText =
        text.substring(0, start) +
        numberedLines.join("\n") +
        text.substring(end);
      cursorPos = start + numberedLines.join("\n").length;
      break;
    }
    default:
      return text;
  }

  return { newText, cursorPos };
};

const parseDescription = (text) => {
  if (!text) return "";

  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

  html = html
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("- ")) {
        return `<span class="text-emerald-600">•</span> ${trimmed.substring(2)}`;
      }
      if (/^\d+\.\s/.test(trimmed)) {
        const match = trimmed.match(/^(\d+\.\s)(.+)/);
        if (match) {
          return `<span class="text-emerald-700 font-medium">${match[1]}</span>${match[2]}`;
        }
      }
      return line;
    })
    .join("<br>");

  html = html.replace(/\n/g, "<br>");
  return html;
};

const FormattedTextarea = ({
  value,
  onChange,
  placeholder,
  label,
  error,
  rows = 4,
}) => {
  const textareaRef = useRef(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleFormat = (formatType) => {
    const result = formatText(value, formatType, textareaRef);
    if (result) {
      onChange(result.newText);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(
            result.cursorPos,
            result.cursorPos
          );
        }
      }, 0);
    }
  };

  const parsedHtml = parseDescription(value);

  return (
    <div className="space-y-1.5">
      <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
        {label}
      </label>

      <div className="rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] overflow-hidden">
        <div className="flex items-center gap-1 px-2 py-1.5 bg-[#fafafa] dark:bg-[#141415] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => handleFormat("bold")}
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.06] dark:hover:bg-white/[0.06] transition-colors duration-150"
            title="Bold: **text**"
          >
            <Bold className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => handleFormat("italic")}
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.06] dark:hover:bg-white/[0.06] transition-colors duration-150"
            title="Italic: *text*"
          >
            <Italic className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => handleFormat("bullet")}
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.06] dark:hover:bg-white/[0.06] transition-colors duration-150"
            title="Bullet: - item"
          >
            <List className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => handleFormat("numbered")}
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.06] dark:hover:bg-white/[0.06] transition-colors duration-150"
            title="Numbered: 1. item"
          >
            <ListOrdered className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>

          <div className="w-px h-4 bg-neutral-900/[0.1] dark:bg-white/[0.1] mx-1.5" />

          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className={`h-7 px-2.5 rounded-[6px] text-[12px] font-medium transition-colors duration-150 ${
              showPreview
                ? "bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415]"
                : "text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.06] dark:hover:bg-white/[0.06]"
            }`}
          >
            {showPreview ? "Edit" : "Preview"}
          </button>
        </div>

        {showPreview ? (
          <div
            className="w-full px-3 py-2.5 bg-white dark:bg-[#19191b] text-[13px] text-[#171717] dark:text-[#ededed] min-h-[110px]"
            dangerouslySetInnerHTML={{ __html: parsedHtml }}
          />
        ) : (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={rows}
            className="w-full px-3 py-2.5 bg-white dark:bg-[#19191b] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] resize-none focus:outline-none"
          />
        )}
      </div>

      <p className="text-[11px] text-[#737373] dark:text-[#85858b]">
        Supports <code className="font-mono">**bold**</code>,{" "}
        <code className="font-mono">*italic*</code>, and{" "}
        <code className="font-mono">- bullet</code> lists.
      </p>

      {error && (
        <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d] mt-1">
          {error}
        </p>
      )}
    </div>
  );
};

const Autocomplete = ({
  value,
  onChange,
  onSelect,
  placeholder,
  error,
  disabled,
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [createdGeneric, setCreatedGeneric] = useState(null);
  const wrapperRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (value && typeof value === "string") {
      setSearchTerm(value);
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchGenerics = useCallback(async (query) => {
    if (!query || query.length < 1) {
      setSuggestions([]);
      setCreatedGeneric(null);
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.searchGenerics(query);
      if (res.data?.generics) {
        setSuggestions(res.data.generics);
        setCreatedGeneric(null);
      } else {
        setSuggestions([]);
        setCreatedGeneric({ name: query, isNew: true });
      }
    } catch (err) {
      console.error("Search generics failed", err);
      setSuggestions([]);
      setCreatedGeneric({ name: query, isNew: true });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    onChange(val);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      searchGenerics(val);
      setIsOpen(true);
    }, 300);
  };

  const handleSelectGeneric = (generic) => {
    setSearchTerm(generic.name);
    onSelect(generic._id, generic.name);
    setSuggestions([]);
    setCreatedGeneric(null);
    setIsOpen(false);
  };

  const handleCreateNew = () => {
    if (searchTerm.trim()) {
      handleSelectGeneric({
        name: searchTerm.trim(),
        _id: searchTerm.trim(),
      });
      toast.success(`Generic "${searchTerm.trim()}" will be created`);
    }
  };

  const filteredSuggestions = suggestions.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative" ref={wrapperRef}>
      <input
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        onFocus={() => searchTerm && setIsOpen(true)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669] ${
          error
            ? "border-[#dc2626] dark:border-[#e5484d]"
            : "border-neutral-900/[0.08] dark:border-white/[0.08]"
        } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
      />

      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <Loader2
            className="w-4 h-4 animate-spin text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
        </div>
      )}

      {isOpen && (filteredSuggestions.length > 0 || createdGeneric) && (
        <div className="absolute z-50 w-full mt-1.5 p-1 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[10px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none max-h-48 overflow-y-auto">
          {filteredSuggestions.map((generic) => (
            <button
              key={generic._id}
              type="button"
              onClick={() => handleSelectGeneric(generic)}
              className="w-full px-3 py-2 rounded-[6px] text-left text-[13px] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] flex items-center gap-2 transition-colors duration-150"
            >
              <Pill
                className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                strokeWidth={1.5}
              />
              <span>{generic.name}</span>
            </button>
          ))}

          {createdGeneric &&
            !filteredSuggestions.find(
              (s) => s.name.toLowerCase() === searchTerm.toLowerCase()
            ) && (
              <button
                type="button"
                onClick={handleCreateNew}
                className="w-full px-3 py-2 rounded-[6px] text-left text-[13px] text-[#059669] dark:text-[#10b981] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] flex items-center gap-2 transition-colors duration-150"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Create new: "{searchTerm}"</span>
              </button>
            )}
        </div>
      )}
    </div>
  );
};

const CreateProductForm = ({
  initialData = null,
  onSuccess,
  onCancel,
  isEditing = false,
  submitLabel = isEditing ? "Update product" : "Add product",
  colorScheme = "emerald",
}) => {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [formData, setFormData] = useState({
    productId: "",
    productName: "",
    productGeneric: "",
    productGenericName: "",
    productSuplier: "",
    strength: "",
    dose: "",
    category: "",
    subCategory: "",
    supplier: "",
    productDescription: "",
    sideEffect: "",
    productPrice: "",
    discountPercentage: "",
    isAvailable: true,
    isCallForPrice: false,
    callForPriceHint: "Please call for price and availability: +8801XXXXXXXXX",
    isMedicine: false,
    dosageForm: "",
    packSize: "",
    prescriptionRequired: false,
    manufacturer: "",
    slug: "",
    metaTitle: "",
    metaDescription: "",
    keywords: "",
  });
  const [productImage, setProductImage] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await adminApi.getCategories();
        setCategories(res?.data?.categories || []);
      } catch (err) {
        console.error("Failed to load categories", err);
      }
    };
    loadCategories();
  }, []);

  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const res = await adminApi.getSuppliers();
        if (res.data?.success !== false) {
          const suppliersData = res.data.suppliers || res.data.data || [];
          setSuppliers(suppliersData);
        }
      } catch (err) {
        console.error("Failed to load suppliers", err);
      }
    };
    loadSuppliers();
  }, []);

  useEffect(() => {
    if (initialData) {
      const supplierId =
        initialData.supplier && typeof initialData.supplier === "object"
          ? initialData.supplier._id || initialData.supplier.id
          : initialData.supplier || "";
      setFormData({
        productId: initialData.productId || "",
        productName: initialData.productName || "",
        productGeneric:
          initialData.productGeneric?._id || initialData.productGeneric || "",
        productGenericName:
          initialData.productGeneric?.name || initialData.productGeneric || "",
        productSuplier:
          initialData.productSupplierName || initialData.productSuplier || "",
        strength: initialData.strength || "",
        dose: initialData.dose || "",
        category:
          initialData.category && typeof initialData.category === "object"
            ? initialData.category._id || initialData.category.id
            : initialData.category || "",
        subCategory:
          initialData.subCategory && typeof initialData.subCategory === "object"
            ? initialData.subCategory._id || initialData.subCategory.id
            : initialData.subCategory || "",
        supplier: supplierId,
        productDescription: initialData.productDescription || "",
        sideEffect: initialData.sideEffect || "",
        productPrice:
          initialData.productPrice !== undefined
            ? initialData.productPrice
            : initialData.priceInfo?.effectivePrice || "",
        discountPercentage:
          initialData.discountPercentage ||
          initialData.priceInfo?.discountPercentage ||
          "",
        isAvailable:
          initialData.isAvailable !== undefined
            ? !!initialData.isAvailable
            : true,
        isCallForPrice: !!initialData.isCallForPrice,
        callForPriceHint:
          initialData.callForPriceHint ||
          "Please call for price and availability: +8801XXXXXXXXX",
        isMedicine: !!initialData.isMedicine,
        dosageForm: initialData.dosageForm || "",
        packSize: initialData.packSize || "",
        prescriptionRequired: !!initialData.prescriptionRequired,
        manufacturer:
          initialData.manufacturer || initialData.productSupplierName || "",
        slug: initialData.slug || "",
        metaTitle: initialData.metaTitle || "",
        metaDescription: initialData.metaDescription || "",
        keywords: Array.isArray(initialData.keywords)
          ? initialData.keywords.join(", ")
          : initialData.keywords || "",
      });
      setProductImage(initialData.productImgUrl || null);
    }
  }, [initialData]);

  useEffect(() => {
    if (!suppliers.length || !formData.productSuplier || formData.supplier)
      return;
    const match = suppliers.find(
      (s) =>
        s.name && s.name.toLowerCase() === formData.productSuplier.toLowerCase()
    );
    if (match?._id) {
      setFormData((prev) => ({ ...prev, supplier: match._id }));
    }
  }, [suppliers, formData.productSuplier, formData.supplier]);

  useEffect(() => {
    if (!formData.category) {
      setSubcategories([]);
      return;
    }

    const loadSubcategories = async () => {
      try {
        const res = await adminApi.getSubCategoriesByCategory(formData.category);
        setSubcategories(res?.data?.subCategories || []);
      } catch (err) {
        console.error("Error fetching subcategories:", err);
        setSubcategories([]);
      }
    };
    loadSubcategories();
  }, [formData.category]);

  const validateForm = useCallback(() => {
    const errors = {};

    if (!formData.productName.trim()) {
      errors.productName = "Product name is required";
    }

    const hasExistingImage = typeof productImage === "string" && productImage;
    if (
      !productImage ||
      (!hasExistingImage && !(productImage instanceof File))
    ) {
      errors.image = "Product image is required";
    }

    if (!formData.isCallForPrice) {
      if (!formData.productPrice && formData.productPrice !== 0) {
        errors.productPrice = "Price is required (or enable Call for Price)";
      } else if (Number(formData.productPrice) < 0) {
        errors.productPrice = "Price must be positive";
      }
    }

    if (
      formData.discountPercentage &&
      (Number(formData.discountPercentage) < 0 ||
        Number(formData.discountPercentage) > 100)
    ) {
      errors.discountPercentage = "Discount must be between 0 and 100";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData, productImage]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);

      let genericId = formData.productGeneric;
      if (formData.productGeneric && formData.productGeneric.length > 0) {
        const isExistingGeneric = /^[0-9a-fA-F]{24}$/.test(
          formData.productGeneric
        );

        if (!isExistingGeneric) {
          try {
            const genericRes = await adminApi.createGeneric({
              name: formData.productGeneric,
            });
            if (genericRes.data?.generic?._id) {
              genericId = genericRes.data.generic._id;
              toast.success("New generic created");
            }
          } catch (genericErr) {
            if (
              genericErr.response?.data?.message === "Generic already exists"
            ) {
              try {
                const searchRes = await adminApi.searchGenerics(
                  formData.productGeneric
                );
                if (searchRes.data?.generics?.[0]?._id) {
                  genericId = searchRes.data.generics[0]._id;
                }
              } catch (searchErr) {
                console.error("Could not find existing generic", searchErr);
              }
            } else {
              console.error("Failed to create generic", genericErr);
            }
          }
        }
      }

      const form = new FormData();
      Object.keys(formData).forEach((key) => {
        const val = key === "productGeneric" ? genericId : formData[key];
        if (val !== undefined && val !== null) {
          form.append(key, typeof val === "boolean" ? String(val) : val);
        }
      });

      if (productImage instanceof File) {
        form.append("file", productImage);
      }

      let response;
      if (isEditing && initialData?._id) {
        response = await adminApi.updateProduct(initialData._id, form);
      } else {
        response = await adminApi.createProduct(form);
      }

      if (response?.data?.success) {
        toast.success(
          response.data.message ||
            (isEditing
              ? "Product updated successfully"
              : "Product added successfully")
        );
        if (onSuccess) onSuccess(response.data);
      } else {
        toast.error(response?.data?.message || "Operation failed");
      }
    } catch (err) {
      console.error("Save failed", err?.response || err);
      toast.error(err?.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Image Upload Section */}
        <div className="lg:col-span-1 space-y-4">
          <ImageUpload
            onImageSelect={(file) => setProductImage(file)}
            currentImage={productImage}
            loading={loading}
            error={formErrors.image}
          />

          <label className="flex items-center gap-2.5 p-3 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] cursor-pointer">
            <input
              type="checkbox"
              checked={!!formData.isAvailable}
              onChange={(e) => handleChange("isAvailable", e.target.checked)}
              className="w-4 h-4 accent-[#059669] rounded"
            />
            <span className="text-[13px] text-[#171717] dark:text-[#ededed]">
              Product is available for sale
            </span>
          </label>
        </div>

        {/* Form Fields */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Product name" required className="md:col-span-2">
            <Input
              placeholder="Enter product name"
              value={formData.productName}
              onChange={(e) => handleChange("productName", e.target.value)}
              error={formErrors.productName}
            />
            {formErrors.productName && (
              <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d] mt-1">
                {formErrors.productName}
              </p>
            )}
          </FormField>

          <FormField label="Product ID">
            <Input
              placeholder="Product ID (optional)"
              value={formData.productId}
              onChange={(e) => handleChange("productId", e.target.value)}
              className="font-mono"
            />
          </FormField>

          <FormField label="Generic name">
            <Autocomplete
              value={formData.productGenericName}
              onChange={(val) => {
                handleChange("productGenericName", val);
                handleChange("productGeneric", val);
              }}
              onSelect={(id, name) => {
                handleChange("productGeneric", id);
                handleChange("productGenericName", name);
              }}
              placeholder="Type to search generics..."
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Strength">
              <Input
                placeholder="e.g. 500mg"
                value={formData.strength}
                onChange={(e) => handleChange("strength", e.target.value)}
              />
            </FormField>
            <FormField label="Dose">
              <Input
                placeholder="e.g. 1+0+1"
                value={formData.dose}
                onChange={(e) => handleChange("dose", e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Category">
            <Select
              value={formData.category}
              onChange={(e) => handleChange("category", e.target.value)}
              options={categories.map((c) => ({ value: c._id, label: c.name }))}
              placeholder="Select category"
              error={formErrors.category}
            />
          </FormField>

          <FormField label="Subcategory">
            <Select
              value={formData.subCategory}
              onChange={(e) => handleChange("subCategory", e.target.value)}
              options={subcategories.map((s) => ({
                value: s._id,
                label: s.name,
              }))}
              placeholder={
                formData.category
                  ? "Select subcategory"
                  : "Select category first"
              }
              disabled={!formData.category}
            />
          </FormField>

          <FormField label="Supplier">
            <Select
              value={formData.supplier}
              onChange={(e) => {
                const selectedId = e.target.value;
                const selectedSupplier = suppliers.find(
                  (s) => s._id === selectedId
                );
                handleChange("supplier", selectedId);
                handleChange("productSuplier", selectedSupplier?.name || "");
              }}
              options={suppliers.map((s) => ({ value: s._id, label: s.name }))}
              placeholder="Select supplier"
            />
          </FormField>

          <FormField label="Price (৳)" required={!formData.isCallForPrice}>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder={
                formData.isCallForPrice ? "Call for price enabled" : "0.00"
              }
              disabled={formData.isCallForPrice}
              value={formData.productPrice}
              onChange={(e) => handleChange("productPrice", e.target.value)}
              error={formErrors.productPrice}
              className="font-mono tabular-nums"
            />
            {formErrors.productPrice && (
              <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d] mt-1">
                {formErrors.productPrice}
              </p>
            )}
          </FormField>

          <FormField label="Discount (%)">
            <Input
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="0"
              value={formData.discountPercentage}
              onChange={(e) =>
                handleChange("discountPercentage", e.target.value)
              }
              error={formErrors.discountPercentage}
              className="font-mono tabular-nums"
            />
            {formErrors.discountPercentage && (
              <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d] mt-1">
                {formErrors.discountPercentage}
              </p>
            )}
          </FormField>

          {/* Call for Price */}
          <div className="md:col-span-2 p-4 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={!!formData.isCallForPrice}
                onChange={(e) =>
                  handleChange("isCallForPrice", e.target.checked)
                }
                className="w-4 h-4 mt-0.5 accent-[#059669] rounded"
              />
              <div>
                <span className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] block">
                  Call for price product
                </span>
                <span className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Hide explicit pricing and show a hotline call prompt on the storefront
                </span>
              </div>
            </label>
            {formData.isCallForPrice && (
              <FormField label="Call for price hint / hotline note">
                <Input
                  placeholder="e.g. Please call for price and availability: +8801XXXXXXXXX"
                  value={formData.callForPriceHint}
                  onChange={(e) =>
                    handleChange("callForPriceHint", e.target.value)
                  }
                />
              </FormField>
            )}
          </div>

          {/* Medical Specs */}
          <div className="md:col-span-2 p-4 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] block">
                  Classification and medical specs
                </span>
                <span className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Dosage form, pack size, manufacturer, and prescription status
                </span>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] self-start">
                <input
                  type="checkbox"
                  checked={!!formData.isMedicine}
                  onChange={(e) => handleChange("isMedicine", e.target.checked)}
                  className="w-4 h-4 accent-[#059669] rounded"
                />
                <span className="text-[12px] font-medium text-[#171717] dark:text-[#ededed]">
                  Is medicine
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-neutral-900/[0.06] dark:border-white/[0.06]">
              <FormField label="Dosage form">
                <Input
                  placeholder="e.g. Tablet, Syrup, Kit"
                  value={formData.dosageForm}
                  onChange={(e) => handleChange("dosageForm", e.target.value)}
                />
              </FormField>
              <FormField label="Pack size">
                <Input
                  placeholder="e.g. 10x10 Strip, 100ml"
                  value={formData.packSize}
                  onChange={(e) => handleChange("packSize", e.target.value)}
                />
              </FormField>
              <FormField label="Manufacturer / brand">
                <Input
                  placeholder="e.g. Square, Incepta"
                  value={formData.manufacturer}
                  onChange={(e) => handleChange("manufacturer", e.target.value)}
                />
              </FormField>
            </div>

            {formData.isMedicine && (
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={!!formData.prescriptionRequired}
                  onChange={(e) =>
                    handleChange("prescriptionRequired", e.target.checked)
                  }
                  className="w-4 h-4 accent-[#dc2626] rounded"
                />
                <span className="text-[12px] font-medium text-[#dc2626] dark:text-[#e5484d]">
                  Prescription required (Rx only)
                </span>
              </label>
            )}
          </div>

          {/* SEO & Metadata */}
          <div className="md:col-span-2 p-4 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-3">
            <div>
              <span className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] block">
                SEO and search metadata
              </span>
              <span className="text-[12px] text-[#737373] dark:text-[#85858b]">
                Custom URL slug, meta title, description, and keywords
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-neutral-900/[0.06] dark:border-white/[0.06]">
              <FormField label="Custom URL slug">
                <Input
                  placeholder="e.g. napa-extra-500mg"
                  value={formData.slug}
                  onChange={(e) => handleChange("slug", e.target.value)}
                  className="font-mono"
                />
              </FormField>
              <FormField label="SEO meta title">
                <Input
                  placeholder="Meta title for search engines"
                  value={formData.metaTitle}
                  onChange={(e) => handleChange("metaTitle", e.target.value)}
                />
              </FormField>
              <FormField
                label="SEO keywords (comma-separated)"
                className="md:col-span-2"
              >
                <Input
                  placeholder="e.g. paracetamol, fever, pain relief"
                  value={formData.keywords}
                  onChange={(e) => handleChange("keywords", e.target.value)}
                />
              </FormField>
              <FormField label="SEO meta description" className="md:col-span-2">
                <Textarea
                  placeholder="Meta description for search engines and social sharing..."
                  rows={2}
                  value={formData.metaDescription}
                  onChange={(e) =>
                    handleChange("metaDescription", e.target.value)
                  }
                />
              </FormField>
            </div>
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <FormattedTextarea
              value={formData.productDescription}
              onChange={(val) => handleChange("productDescription", val)}
              placeholder="Enter product description..."
              label="Description"
              error={formErrors.productDescription}
              rows={5}
            />
          </div>

          {/* Side Effects */}
          <FormField label="Side effects" className="md:col-span-2">
            <Textarea
              placeholder="Enter side effects..."
              rows={3}
              value={formData.sideEffect}
              onChange={(e) => handleChange("sideEffect", e.target.value)}
              className="whitespace-pre-wrap"
            />
          </FormField>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="h-9 px-5 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center gap-2 disabled:opacity-50 transition-opacity duration-150"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              <span>Saving...</span>
            </>
          ) : (
            <span>{submitLabel}</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default CreateProductForm;
export { parseDescription };
