import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { adminApi, API_URL } from "../api/adminApi";
import {
  ArrowLeft,
  Image as ImageIcon,
  Package,
  RefreshCcw,
  Search,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageContainer, PageHeader, StatusDot } from "../components/AdminUI.jsx";

const normalize = (value) => (value ?? "").toString().toLowerCase();

const extractId = (value) => {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object") return value._id || value.id || null;
  return null;
};

const extractName = (value) => {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    return (
      value.name ||
      value.categoryName ||
      value.subCategoryName ||
      value.supplierName ||
      null
    );
  }
  return null;
};

const ProductFilter = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const categoryId = query.get("category");
  const subCategoryId = query.get("subCategory");
  const genericId = query.get("generic");
  const genericName = query.get("genericName");
  const supplierName = query.get("supplier");
  const supplierId = query.get("supplierId");
  const displayName = query.get("name") || genericName || supplierName || "";

  const filterType = categoryId
    ? "category"
    : subCategoryId
    ? "subCategory"
    : genericId || genericName
    ? "generic"
    : supplierName
    ? "supplier"
    : "all";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterAvailability, setFilterAvailability] = useState("All");

  const matchesCategory = (product, id) => {
    if (!id) return true;
    const category = product.category || product.getCategory || product.productCategory;
    const categoryIdValue = extractId(category) || (typeof category === "string" ? category : null);
    return categoryIdValue === id;
  };

  const matchesSubCategory = (product, id) => {
    if (!id) return true;
    const subCategory = product.subCategory || product.getSubCategory || product.productSubCategory;
    const subCategoryIdValue =
      extractId(subCategory) || (typeof subCategory === "string" ? subCategory : null);
    return subCategoryIdValue === id;
  };

  const matchesGeneric = (product, id, name) => {
    if (!id && !name) return true;
    const candidates = [];
    if (product.productGeneric) {
      if (typeof product.productGeneric === "string") {
        candidates.push(product.productGeneric);
      } else {
        if (product.productGeneric._id) candidates.push(product.productGeneric._id);
        if (product.productGeneric.name) candidates.push(product.productGeneric.name);
      }
    }
    if (product.generic?.name) candidates.push(product.generic.name);
    if (product.getGeneric?.name) candidates.push(product.getGeneric.name);

    const targets = [id, name].filter(Boolean).map(normalize);
    return candidates.some((c) => targets.includes(normalize(c)));
  };

  const matchesSupplier = (product, supplier, suppId) => {
    if (!supplier && !suppId) return true;
    const candidates = [
      product.productSuplier,
      product.getSupplier?.supplierName,
      product.supplier?.name,
    ].filter(Boolean);

    if (supplier && candidates.some((c) => normalize(c) === normalize(supplier))) {
      return true;
    }
    if (suppId && candidates.some((c) => normalize(c) === normalize(suppId))) {
      return true;
    }
    return false;
  };

  const getBackPath = () => {
    switch (filterType) {
      case "category":
        return "/catagories";
      case "subCategory":
        return "/sub-category";
      case "generic":
        return "/generic";
      case "supplier":
        return "/suppliers";
      default:
        return "/products-list";
    }
  };

  const getHeaderTitle = () => {
    switch (filterType) {
      case "category":
        return "Category products";
      case "subCategory":
        return "Subcategory products";
      case "generic":
        return "Generic products";
      case "supplier":
        return "Supplier products";
      default:
        return "Filtered products";
    }
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const limit = 100;
      let page = 1;
      let totalPages = 1;
      let allProducts = [];
      const baseParams = {};

      if (categoryId) baseParams.category = categoryId;
      if (subCategoryId) baseParams.subCategory = subCategoryId;

      do {
        const res = await adminApi.getProductsFiltered({ page, limit, ...baseParams });
        const payload = res?.data || {};
        const productsList = payload.products || payload.data || payload.results || [];
        if (Array.isArray(productsList)) {
          allProducts = allProducts.concat(productsList);
        }
        totalPages =
          payload.totalPages ||
          Math.ceil((payload.totalProducts || payload.total || productsList.length) / limit) ||
          1;
        page += 1;
      } while (page <= totalPages);

      let filtered = allProducts;
      if (genericId || genericName) {
        filtered = filtered.filter((product) => matchesGeneric(product, genericId, genericName));
      }
      if (supplierName) {
        filtered = filtered.filter((product) => matchesSupplier(product, supplierName, supplierId));
      }
      if (categoryId) {
        filtered = filtered.filter((product) => matchesCategory(product, categoryId));
      }
      if (subCategoryId) {
        filtered = filtered.filter((product) => matchesSubCategory(product, subCategoryId));
      }

      setProducts(filtered);
    } catch (err) {
      console.error("Failed to load filtered products", err?.response || err);
      toast.error("Failed to load filtered products");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [categoryId, subCategoryId, genericId, genericName, supplierName, supplierId]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      !search.trim() ||
      [
        product.productName,
        product.productId,
        product.productGeneric,
        product.productSuplier,
        product.getSupplier?.supplierName,
      ]
        .filter(Boolean)
        .some((value) => normalize(value).includes(normalize(search)));

    const matchesAvailability =
      filterAvailability === "All" ||
      (filterAvailability === "Available" && product.isAvailable) ||
      (filterAvailability === "Unavailable" && !product.isAvailable);

    return matchesSearch && matchesAvailability;
  });

  const stats = [
    { label: "All", value: products.length },
    { label: "Available", value: products.filter((p) => p.isAvailable).length },
    { label: "Unavailable", value: products.filter((p) => !p.isAvailable).length },
  ];

  return (
    <PageContainer>
      <PageHeader
        title={getHeaderTitle()}
        subtitle={displayName ? `Filtered by: ${displayName}` : "View filtered products in catalog"}
        syncing={loading}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate(getBackPath())}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
              Back
            </button>
            <button
              type="button"
              onClick={fetchProducts}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              <RefreshCcw className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
              Refresh
            </button>
          </>
        }
      />

      {/* Filter Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {stats.map(({ label, value }) => {
          const active = filterAvailability === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setFilterAvailability(label)}
              className={`text-left p-4 rounded-[12px] border transition-colors ${
                active
                  ? "border-[#059669] dark:border-[#10b981] bg-[#ecfdf5]/50 dark:bg-[#059669]/10"
                  : "border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              }`}
            >
              <p className="text-[12px] text-[#737373] dark:text-[#85858b]">{label}</p>
              <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
                {value}
              </p>
            </button>
          );
        })}
        <div className="p-4 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Showing</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {filteredProducts.length}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-4 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-3 flex items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, generic, or supplier..."
            className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
        {loading && products.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading products...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th className="px-4 py-3 text-left font-medium">Image</th>
                  <th className="px-4 py-3 text-left font-medium">Product</th>
                  <th className="px-4 py-3 text-left font-medium">Category</th>
                  <th className="px-4 py-3 text-left font-medium">Price</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12">
                      <Package
                        className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-2"
                        strokeWidth={1.5}
                      />
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                        No products found
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product, index) => (
                    <tr
                      key={product._id || product.id || index}
                      className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        {product.productImgUrl ? (
                          <img
                            src={
                              product.productImgUrl.startsWith("http")
                                ? product.productImgUrl
                                : `${API_URL}${product.productImgUrl}`
                            }
                            alt={product.productName}
                            className="w-12 h-12 object-cover rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-12 h-12 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] flex items-center justify-center">
                            <ImageIcon
                              className="w-5 h-5 text-[#737373] dark:text-[#85858b]"
                              strokeWidth={1.5}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.productName || product.productId || "—"}
                        </div>
                        <div className="text-[12px] text-[#737373] dark:text-[#85858b]">
                          {typeof product.productGeneric === "object"
                            ? product.productGeneric?.name
                            : product.productGeneric || "—"}
                          {product.strength ? ` · ${product.strength}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                        {extractName(product.category || product.getCategory) || "—"}
                        {" / "}
                        {extractName(product.subCategory || product.getSubCategory) || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {product.priceInfo ? (
                          <div className="flex flex-col">
                            <span className="font-medium text-[#171717] dark:text-[#ededed]">
                              ৳{product.priceInfo.effectivePrice}
                            </span>
                            <span className="text-[11px] text-[#737373] dark:text-[#85858b] line-through">
                              ৳{product.priceInfo.originalPrice}
                            </span>
                          </div>
                        ) : product.productPrice ? (
                          <span>৳{product.productPrice}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusDot
                          tone={product.isAvailable ? "success" : "danger"}
                          label={product.isAvailable ? "Available" : "Unavailable"}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/product/${product._id || product.id}`)}
                          className="text-[13px] font-medium text-[#059669] dark:text-[#10b981] hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
};

export default ProductFilter;
