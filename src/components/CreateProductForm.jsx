import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { adminApi, API_URL } from '../api/adminApi';
import {
  Loader2, X, Upload, Image as ImageIcon, CheckCircle,
  ChevronDown, Package, DollarSign, Search, Plus, Pill,
  Bold, Italic, List, ListOrdered
} from 'lucide-react';
import toast from 'react-hot-toast';

// Custom Select Component
export const Select = ({
  value,
  onChange,
  options,
  placeholder,
  className = "",
  error,
  disabled
}) => (
  <div className={`relative ${className}`}>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
        ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
        ${error ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-emerald-300"}
      `}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
  </div>
);

// Image Upload Component
export const ImageUpload = ({ onImageSelect, currentImage, loading, label = "Product Image", error }) => {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!currentImage) {
      setPreview(null);
    } else if (typeof currentImage === 'string') {
      setPreview(currentImage.startsWith('http') ? currentImage : `${API_URL}${currentImage}`);
    } else if (currentImage instanceof File) {
      setPreview(URL.createObjectURL(currentImage));
    } else {
      setPreview(null);
    }
  }, [currentImage]);

  const handleFile = (file) => {
    if (file && file.type.startsWith('image/')) {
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
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-500">*</span>
      </label>
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300
          ${isDragging ? 'border-emerald-500 bg-emerald-50' : error ? 'border-red-300 bg-red-50' : 'border-gray-300 hover:border-emerald-400 hover:bg-gray-50'}
          ${preview ? 'border-solid' : ''}`}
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
              className="max-h-48 mx-auto rounded-lg object-contain shadow-md"
            />
            <div className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-lg">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-colors
              ${isDragging ? 'bg-emerald-100' : error ? 'bg-red-100' : 'bg-gray-100'}`}>
              <Upload className={`w-8 h-8 ${isDragging ? 'text-emerald-600' : error ? 'text-red-500' : 'text-gray-400'}`} />
            </div>
            <p className="text-gray-600 font-medium">Drop image here or click to upload</p>
            <p className="text-sm text-gray-400 mt-1">Supports JPG, PNG, WEBP</p>
          </div>
        )}
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

// Form Field Component
export const FormField = ({ label, children, required = false, className = "" }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

export const Input = ({ error, ...props }) => (
  <input
    {...props}
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
      focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}
      disabled:bg-gray-100 disabled:cursor-not-allowed`}
  />
);

export const Textarea = ({ error, ...props }) => (
  <textarea
    {...props}
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none resize-none
      focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}`}
  />
);

// Format text with simple markup
const formatText = (text, formatType, textareaRef) => {
  if (!textareaRef.current || !text) return;
  
  const textarea = textareaRef.current;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selectedText = text.substring(start, end);
  
  let newText = '';
  let cursorPos = start;
  
  switch (formatType) {
    case 'bold':
      newText = text.substring(0, start) + `**${selectedText}**` + text.substring(end);
      cursorPos = start + selectedText.length + 4;
      break;
    case 'italic':
      newText = text.substring(0, start) + `*${selectedText}*` + text.substring(end);
      cursorPos = start + selectedText.length + 2;
      break;
    case 'bullet':
      // Add bullet to each line in selection or just current line
      const lines = selectedText.split('\n');
      const bulletedLines = lines.map(line => line.trim().startsWith('- ') ? line : `- ${line.trim()}`);
      newText = text.substring(0, start) + bulletedLines.join('\n') + text.substring(end);
      cursorPos = start + bulletedLines.join('\n').length;
      break;
    case 'numbered':
      // Add number to each line in selection or just current line
      const numLines = selectedText.split('\n');
      let counter = 1;
      const numberedLines = numLines.map(line => {
        const trimmed = line.replace(/^\d+\.\s*/, '').trim();
        return `${counter++}. ${trimmed}`;
      });
      newText = text.substring(0, start) + numberedLines.join('\n') + text.substring(end);
      cursorPos = start + numberedLines.join('\n').length;
      break;
    default:
      return text;
  }
  
  return { newText, cursorPos };
};

// Parse formatted text to HTML for preview
const parseDescription = (text) => {
  if (!text) return '';
  
  // Escape HTML first to prevent XSS
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '<')
    .replace(/>/g, '>');
  
  // Bold: **text** → <strong>text</strong>
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  
  // Italic: *text* → <em>text</em>
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  
  // Bullet list: - item (on new line) → • item
  html = html.split('\n').map(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      return `<span class="text-emerald-600">•</span> ${trimmed.substring(2)}`;
    }
    // Check for numbered items
    if (/^\d+\.\s/.test(trimmed)) {
      const match = trimmed.match(/^(\d+\.\s)(.+)/);
      if (match) {
        return `<span class="text-blue-600 font-medium">${match[1]}</span>${match[2]}`;
      }
    }
    return line;
  }).join('<br>');
  
  // Preserve line breaks
  html = html.replace(/\n/g, '<br>');
  
  return html;
};

// Formatted Textarea Component with Toolbar (FOR DESCRIPTION ONLY)
const FormattedTextarea = ({ value, onChange, placeholder, label, error, rows = 4 }) => {
  const textareaRef = useRef(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleFormat = (formatType) => {
    const result = formatText(value, formatType, textareaRef);
    if (result) {
      onChange(result.newText);
      // Restore cursor position after state update
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(result.cursorPos, result.cursorPos);
        }
      }, 0);
    }
  };

  const parsedHtml = parseDescription(value);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      
      {/* Formatting Toolbar */}
      <div className="flex items-center gap-1 p-2 bg-gray-100 rounded-t-xl border-2 border-b-0 border-gray-200">
        <button
          type="button"
          onClick={() => handleFormat('bold')}
          className="p-2 hover:bg-white rounded-lg transition-colors"
          title="Bold: **text**"
        >
          <Bold className="w-4 h-4 text-gray-700" />
        </button>
        <button
          type="button"
          onClick={() => handleFormat('italic')}
          className="p-2 hover:bg-white rounded-lg transition-colors"
          title="Italic: *text*"
        >
          <Italic className="w-4 h-4 text-gray-700" />
        </button>
        <button
          type="button"
          onClick={() => handleFormat('bullet')}
          className="p-2 hover:bg-white rounded-lg transition-colors"
          title="Bullet: - item"
        >
          <List className="w-4 h-4 text-gray-700" />
        </button>
        <button
          type="button"
          onClick={() => handleFormat('numbered')}
          className="p-2 hover:bg-white rounded-lg transition-colors"
          title="Numbered: 1. item"
        >
          <ListOrdered className="w-4 h-4 text-gray-700" />
        </button>
        
        <div className="w-px h-6 bg-gray-300 mx-2"></div>
        
        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
            showPreview ? 'bg-emerald-500 text-white' : 'bg-white text-gray-700 hover:bg-gray-200'
          }`}
        >
          {showPreview ? 'Edit' : 'Preview'}
        </button>
      </div>
      
      {showPreview ? (
        <div 
          className="w-full px-4 py-3 bg-white border-2 rounded-b-xl min-h-[100px] prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: parsedHtml }}
        />
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows}
          className={`w-full px-4 py-3 bg-white border-2 rounded-b-xl appearance-none resize-none
            focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
            transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
        />
      )}
      
      {/* Formatting Guide */}
      <div className="text-xs text-gray-500 space-y-1 bg-gray-50 p-3 rounded-lg">
        <p className="font-medium text-gray-700">Formatting Guide:</p>
        <p><strong>Bold:</strong> <code className="bg-gray-200 px-1 rounded">**text**</code> → <strong>text</strong></p>
        <p><strong>Italic:</strong> <code className="bg-gray-200 px-1 rounded">*text*</code> → <span className="italic">text</span></p>
        <p><strong>Bullet:</strong> <code className="bg-gray-200 px-1 rounded">- item</code> → • item</p>
        <p><strong>Line breaks:</strong> Press Enter for new line</p>
      </div>
      
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
};

// Autocomplete Component for Generic Name
const Autocomplete = ({
  value,
  onChange,
  onSelect,
  placeholder,
  error,
  disabled
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [createdGeneric, setCreatedGeneric] = useState(null);
  const wrapperRef = useRef(null);
  const debounceRef = useRef(null);

  // Filter suggestions when value changes externally
  useEffect(() => {
    if (value && typeof value === 'string') {
      setSearchTerm(value);
    }
  }, [value]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search for generics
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
        // No exact match found - suggest creating new
        setSuggestions([]);
        setCreatedGeneric({
          name: query,
          isNew: true
        });
      }
    } catch (err) {
      console.error("Search generics failed", err);
      setSuggestions([]);
      // Show option to create new generic
      setCreatedGeneric({
        name: query,
        isNew: true
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    onChange(val);

    // Clear debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Debounce search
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
      handleSelectGeneric({ name: searchTerm.trim(), _id: searchTerm.trim() });
      toast.success(`Generic "${searchTerm.trim()}" will be created`);
    }
  };

  const filteredSuggestions = suggestions.filter(
    s => s.name.toLowerCase().includes(searchTerm.toLowerCase())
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
        className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
          focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
          transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}
          ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      />
      
      {/* Loading indicator */}
      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
        </div>
      )}

      {/* Dropdown */}
      {isOpen && (filteredSuggestions.length > 0 || createdGeneric) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
          {/* Existing generics */}
          {filteredSuggestions.map((generic) => (
            <button
              key={generic._id}
              type="button"
              onClick={() => handleSelectGeneric(generic)}
              className="w-full px-4 py-2 text-left hover:bg-emerald-50 flex items-center gap-2 transition-colors"
            >
              <Pill className="w-4 h-4 text-emerald-500" />
              <span>{generic.name}</span>
            </button>
          ))}

          {/* Option to create new generic */}
          {createdGeneric && !filteredSuggestions.find(s => s.name.toLowerCase() === searchTerm.toLowerCase()) && (
            <button
              type="button"
              onClick={handleCreateNew}
              className="w-full px-4 py-2 text-left hover:bg-emerald-50 flex items-center gap-2 transition-colors text-emerald-600"
            >
              <Plus className="w-4 h-4" />
              <span>Create new: "{searchTerm}"</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// Main CreateProductForm Component
const CreateProductForm = ({
  initialData = null,
  onSuccess,
  onCancel,
  isEditing = false,
  submitLabel = isEditing ? "Update Product" : "Add Product",
  colorScheme = "emerald"
}) => {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [formData, setFormData] = useState({
    productId: "",
    productName: "",
    productGeneric: "", // stores ID for submission
    productGenericName: "", // stores name for display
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
    // Call for Price (#10)
    isCallForPrice: false,
    callForPriceHint: "Please call for price and availability: +8801XXXXXXXXX",
    // Medicine vs Non-medicine specs (#2, #11)
    isMedicine: false,
    dosageForm: "",
    packSize: "",
    prescriptionRequired: false,
    manufacturer: "",
    // Dynamic SEO (#28)
    slug: "",
    metaTitle: "",
    metaDescription: "",
    keywords: "",
  });
  const [productImage, setProductImage] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Track if form has been submitted (for validation display)
  const [submitted, setSubmitted] = useState(false);

  const colorClasses = {
    emerald: {
      primary: "bg-emerald-600 hover:bg-emerald-700",
      focus: "focus:ring-emerald-500",
      border: "hover:border-emerald-300",
    },
    teal: {
      primary: "bg-teal-600 hover:bg-teal-700",
      focus: "focus:ring-teal-500",
      border: "hover:border-teal-300",
    },
    violet: {
      primary: "bg-violet-600 hover:bg-violet-700",
      focus: "focus:ring-violet-500",
      border: "hover:border-violet-300",
    },
  };

  const theme = colorClasses[colorScheme] || colorClasses.emerald;

  // Fetch categories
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

  // Fetch suppliers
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

  // Initialize form with initial data
  useEffect(() => {
    if (initialData) {
      const supplierId = initialData.supplier && typeof initialData.supplier === "object" 
        ? initialData.supplier._id || initialData.supplier.id 
        : initialData.supplier || "";
      setFormData({
        productId: initialData.productId || "",
        productName: initialData.productName || "",
        productGeneric: initialData.productGeneric?._id || initialData.productGeneric || "",
        productGenericName: initialData.productGeneric?.name || initialData.productGeneric || "",
        productSuplier: initialData.productSupplierName || initialData.productSuplier || "",
        strength: initialData.strength || "",
        dose: initialData.dose || "",
        category: initialData.category && typeof initialData.category === "object" 
          ? initialData.category._id || initialData.category.id 
          : initialData.category || "",
        subCategory: initialData.subCategory && typeof initialData.subCategory === "object" 
          ? initialData.subCategory._id || initialData.subCategory.id 
          : initialData.subCategory || "",
        supplier: supplierId,
        productDescription: initialData.productDescription || "",
        sideEffect: initialData.sideEffect || "",
        productPrice: initialData.productPrice !== undefined ? initialData.productPrice : initialData.priceInfo?.effectivePrice || "",
        discountPercentage: initialData.discountPercentage || initialData.priceInfo?.discountPercentage || "",
        isAvailable: initialData.isAvailable !== undefined ? !!initialData.isAvailable : true,
        isCallForPrice: !!initialData.isCallForPrice,
        callForPriceHint: initialData.callForPriceHint || "Please call for price and availability: +8801XXXXXXXXX",
        isMedicine: !!initialData.isMedicine,
        dosageForm: initialData.dosageForm || "",
        packSize: initialData.packSize || "",
        prescriptionRequired: !!initialData.prescriptionRequired,
        manufacturer: initialData.manufacturer || initialData.productSupplierName || "",
        slug: initialData.slug || "",
        metaTitle: initialData.metaTitle || "",
        metaDescription: initialData.metaDescription || "",
        keywords: Array.isArray(initialData.keywords) ? initialData.keywords.join(", ") : initialData.keywords || "",
      });
      setProductImage(initialData.productImgUrl || null);
    }
  }, [initialData]);

  useEffect(() => {
    if (!suppliers.length || !formData.productSuplier || formData.supplier) return;
    const match = suppliers.find(
      (s) => s.name && s.name.toLowerCase() === formData.productSuplier.toLowerCase()
    );
    if (match?._id) {
      setFormData((prev) => ({ ...prev, supplier: match._id }));
    }
  }, [suppliers, formData.productSuplier, formData.supplier]);

  // Fetch subcategories when category changes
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
        console.error('Error fetching subcategories:', err);
        setSubcategories([]);
      }
    };
    loadSubcategories();
  }, [formData.category]);

  // Validate form
  const validateForm = useCallback(() => {
    const errors = {};

    // Require product name
    if (!formData.productName.trim()) {
      errors.productName = "Product name is required";
    }
    
    // Require product image (only if not editing with existing image)
    const hasExistingImage = typeof productImage === 'string' && productImage;
    if (!productImage || (!hasExistingImage && !(productImage instanceof File))) {
      errors.image = "Product image is required";
    }
    
    // Require price only if Call For Price is not enabled
    if (!formData.isCallForPrice) {
      if (!formData.productPrice && formData.productPrice !== 0) {
        errors.productPrice = "Price is required (or enable Call for Price)";
      } else if (Number(formData.productPrice) < 0) {
        errors.productPrice = "Price must be positive";
      }
    }
    
    // Validate discount if provided
    if (formData.discountPercentage && (Number(formData.discountPercentage) < 0 || Number(formData.discountPercentage) > 100)) {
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

      // Check if generic name is new (not an existing _id)
      let genericId = formData.productGeneric;
      if (formData.productGeneric && formData.productGeneric.length > 0) {
        // Check if it's an existing generic or a new one
        const isExistingGeneric = /^[0-9a-fA-F]{24}$/.test(formData.productGeneric);
        
        if (!isExistingGeneric) {
          // Create new generic first
          try {
            const genericRes = await adminApi.createGeneric({
              name: formData.productGeneric
            });
            if (genericRes.data?.generic?._id) {
              genericId = genericRes.data.generic._id;
              toast.success("New generic created");
            }
          } catch (genericErr) {
            // Generic might already exist with same name
            if (genericErr.response?.data?.message === "Generic already exists") {
              // Find the existing generic by searching
              try {
                const searchRes = await adminApi.searchGenerics(formData.productGeneric);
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
        const val = key === 'productGeneric' ? genericId : formData[key];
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
        toast.success(response.data.message || (isEditing ? "Product updated successfully" : "Product added successfully"));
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
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleImageSelect = (file) => {
    setProductImage(file);
  };

  const resetForm = () => {
    setFormData({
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
    setProductImage(null);
    setFormErrors({});
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Image Upload Section */}
        <div className="lg:col-span-1">
          <ImageUpload
            onImageSelect={handleImageSelect}
            currentImage={productImage}
            loading={loading}
            error={formErrors.image}
          />
        </div>

        {/* Form Fields */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Product Name" required className="md:col-span-2">
            <Input
              placeholder="Enter product name"
              value={formData.productName}
              onChange={(e) => handleChange('productName', e.target.value)}
              error={formErrors.productName}
            />
            {formErrors.productName && <p className="text-red-500 text-xs mt-1">{formErrors.productName}</p>}
          </FormField>

          <FormField label="Product ID">
            <Input
              placeholder="Product ID (optional)"
              value={formData.productId}
              onChange={(e) => handleChange('productId', e.target.value)}
            />
          </FormField>

          <FormField label="Generic Name">
            <Autocomplete
              value={formData.productGenericName}
              onChange={(val) => {
                handleChange('productGenericName', val);
                handleChange('productGeneric', val); // Store name initially
              }}
              onSelect={(id, name) => {
                handleChange('productGeneric', id);
                handleChange('productGenericName', name);
              }}
              placeholder="Type to search generics..."
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Strength">
              <Input
                placeholder="Strength"
                value={formData.strength}
                onChange={(e) => handleChange('strength', e.target.value)}
              />
            </FormField>
            <FormField label="Dose">
              <Input
                placeholder="Dose"
                value={formData.dose}
                onChange={(e) => handleChange('dose', e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Category">
            <Select
              value={formData.category}
              onChange={(e) => handleChange('category', e.target.value)}
              options={categories.map(c => ({ value: c._id, label: c.name }))}
              placeholder="Select category"
              error={formErrors.category}
            />
          </FormField>

          <FormField label="SubCategory">
            <Select
              value={formData.subCategory}
              onChange={(e) => handleChange('subCategory', e.target.value)}
              options={subcategories.map(s => ({ value: s._id, label: s.name }))}
              placeholder={formData.category ? "Select subcategory" : "Select category first"}
              disabled={!formData.category}
            />
          </FormField>

          <FormField label="Supplier">
            <Select
              value={formData.supplier}
              onChange={(e) => {
                const selectedId = e.target.value;
                const selectedSupplier = suppliers.find((s) => s._id === selectedId);
                handleChange('supplier', selectedId);
                handleChange('productSuplier', selectedSupplier?.name || "");
              }}
              options={suppliers.map(s => ({ value: s._id, label: s.name }))}
              placeholder="Select supplier"
            />
          </FormField>

          <FormField label="Price (৳)" required={!formData.isCallForPrice}>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder={formData.isCallForPrice ? "Call for Price enabled" : "0.00"}
              disabled={formData.isCallForPrice}
              value={formData.productPrice}
              onChange={(e) => handleChange('productPrice', e.target.value)}
              error={formErrors.productPrice}
            />
          </FormField>

          <FormField label="Discount (%)">
            <Input
              type="number"
              step="0.01"
              min="0"
              max="100"
              placeholder="0"
              value={formData.discountPercentage}
              onChange={(e) => handleChange('discountPercentage', e.target.value)}
              error={formErrors.discountPercentage}
            />
          </FormField>

          {/* Call for Price Section (#10) */}
          <div className="md:col-span-2 p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={!!formData.isCallForPrice}
                onChange={(e) => handleChange('isCallForPrice', e.target.checked)}
                className="w-5 h-5 text-amber-600 rounded focus:ring-amber-500"
              />
              <div>
                <span className="font-semibold text-gray-800 text-sm">Call for Price Product</span>
                <p className="text-xs text-gray-500">Hide explicit pricing and show a hotline call prompt on customer frontend</p>
              </div>
            </label>
            {formData.isCallForPrice && (
              <FormField label="Call for Price Hint / Hotline Note">
                <Input
                  placeholder="e.g. Please call for price and availability: +8801XXXXXXXXX"
                  value={formData.callForPriceHint}
                  onChange={(e) => handleChange('callForPriceHint', e.target.value)}
                />
              </FormField>
            )}
          </div>

          {/* Medicine vs Medical Kit/Equipment Specs (#2, #11) */}
          <div className="md:col-span-2 p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-gray-800 text-sm">Product Classification & Medical Specs</span>
                <p className="text-xs text-gray-500">Configure dosage form, pack size, manufacturer, and prescription requirement</p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-emerald-300 shadow-xs">
                <input
                  type="checkbox"
                  checked={!!formData.isMedicine}
                  onChange={(e) => handleChange('isMedicine', e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <span className="text-xs font-semibold text-emerald-800">Is Medicine</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-emerald-100">
              <FormField label="Dosage Form">
                <Input
                  placeholder="e.g. Tablet, Syrup, Kit, Device"
                  value={formData.dosageForm}
                  onChange={(e) => handleChange('dosageForm', e.target.value)}
                />
              </FormField>
              <FormField label="Pack Size">
                <Input
                  placeholder="e.g. 10x10 Strip, 100ml, 1 Box"
                  value={formData.packSize}
                  onChange={(e) => handleChange('packSize', e.target.value)}
                />
              </FormField>
              <FormField label="Manufacturer / Brand">
                <Input
                  placeholder="e.g. Square, Incepta, B. Braun"
                  value={formData.manufacturer}
                  onChange={(e) => handleChange('manufacturer', e.target.value)}
                />
              </FormField>
            </div>

            {formData.isMedicine && (
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={!!formData.prescriptionRequired}
                  onChange={(e) => handleChange('prescriptionRequired', e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <span className="text-xs font-semibold text-red-600">Prescription Required (Rx Only)</span>
              </label>
            )}
          </div>

          {/* Dynamic SEO & Metadata Section (#28) */}
          <div className="md:col-span-2 p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-3">
            <div>
              <span className="font-semibold text-gray-800 text-sm">Dynamic SEO & Search Metadata</span>
              <p className="text-xs text-gray-500">Configure custom URL slug, Google search title, description, and keywords</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-sky-100">
              <FormField label="Custom URL Slug (Optional)">
                <Input
                  placeholder="e.g. napa-extra-500mg"
                  value={formData.slug}
                  onChange={(e) => handleChange('slug', e.target.value)}
                />
              </FormField>
              <FormField label="SEO Meta Title">
                <Input
                  placeholder="Meta title for Google search"
                  value={formData.metaTitle}
                  onChange={(e) => handleChange('metaTitle', e.target.value)}
                />
              </FormField>
              <FormField label="SEO Keywords (comma-separated)" className="md:col-span-2">
                <Input
                  placeholder="e.g. paracetamol, fever, pain relief, medicine"
                  value={formData.keywords}
                  onChange={(e) => handleChange('keywords', e.target.value)}
                />
              </FormField>
              <FormField label="SEO Meta Description" className="md:col-span-2">
                <Textarea
                  placeholder="Meta description for search engines and social sharing..."
                  rows={2}
                  value={formData.metaDescription}
                  onChange={(e) => handleChange('metaDescription', e.target.value)}
                />
              </FormField>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition">
              <input
                type="checkbox"
                checked={!!formData.isAvailable}
                onChange={(e) => handleChange('isAvailable', e.target.checked)}
                className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <span className="text-gray-700">Product is available for sale</span>
            </label>
          </div>

          {/* Description WITH Formatting */}
          <div className="md:col-span-2">
            <FormattedTextarea
              value={formData.productDescription}
              onChange={(val) => handleChange('productDescription', val)}
              placeholder="Enter product description...&#10;Use toolbar for formatting or type:&#10;**Bold text**&#10;*Italic text*&#10;- Bullet item"
              label="Description"
              error={formErrors.productDescription}
              rows={5}
            />
          </div>

          {/* Side Effects WITHOUT Formatting (plain textarea) */}
          <FormField label="Side Effects" className="md:col-span-2">
            <Textarea
              placeholder="Enter side effects..."
              rows={3}
              value={formData.sideEffect}
              onChange={(e) => handleChange('sideEffect', e.target.value)}
              className="whitespace-pre-wrap"
            />
          </FormField>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition font-medium"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className={`px-6 py-2.5 text-white rounded-xl transition font-medium flex items-center gap-2 disabled:opacity-50 ${theme.primary}`}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            submitLabel
          )}
        </button>
      </div>
    </form>
  );
};

export default CreateProductForm;

// Export parseDescription for use in ProductDetails
export { parseDescription };

