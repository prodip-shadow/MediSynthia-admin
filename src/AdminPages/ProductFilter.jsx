import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { adminApi, API_URL } from "../api/adminApi";
import {
  ArrowLeft,
  Building,
  Image as ImageIcon,
  Loader2,
  Package,
  Pill,
  RefreshCcw,
  Search,
  Tag,
} from "lucide-react";
import toast from "react-hot-toast";

const statColorMap = {
  All: "bg-white text-gray-700 hover:bg-gray-50",
  Available: "bg-white text-emerald-700 hover:bg-emerald-50",
  Unavailable: "bg-white text-red-700 hover:bg-red-50",
};

const StatCard = ({ title, value, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full p-4 rounded-xl shadow-sm flex flex-col items-center transition-all duration-300 transform hover:scale-[1.02]
      ${isActive ? "ring-2 ring-emerald-500" : ""}
      ${statColorMap[title] || "bg-white text-gray-700 hover:bg-gray-50"}`}
  >
    <p className="text-sm font-medium">{title}</p>
    <h2 className="text-2xl font-bold mt-1">{value}</h2>
  </button>
);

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
    const subCategoryIdValue = extractId(subCategory) || (typeof subCategory === "string" ? subCategory : null);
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

    // Try matching by name if supplier name is provided
    if (supplier) {
      if (candidates.some((c) => normalize(c) === normalize(supplier))) {
        return true;
      }
    }
    
    // Try matching by ID if supplier ID is provided
    if (suppId) {
      if (candidates.some((c) => normalize(c) === normalize(suppId))) {
        return true;
      }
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

  const getHeaderIcon = () => {
    switch (filterType) {
      case "category":
        return <Tag className="h-8 w-8" />;
      case "subCategory":
        return <Tag className="h-8 w-8" />;
      case "generic":
        return <Pill className="h-8 w-8" />;
      case "supplier":
        return <Building className="h-8 w-8" />;
      default:
        return <Package className="h-8 w-8" />;
    }
  };

  const getHeaderTitle = () => {
    switch (filterType) {
      case "category":
        return "Category Products";
      case "subCategory":
        return "Subcategory Products";
      case "generic":
        return "Generic Products";
      case "supplier":
        return "Supplier Products";
      default:
        return "Filtered Products";
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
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
        filtered = filtered.filter((product) => matchesSupplier(product, supplierName));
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
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [categoryId, subCategoryId, genericId, genericName, supplierName, supplierId]);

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

  return (
    <section className="mx-auto mt-6 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              {getHeaderIcon()}
              <div>
                <h1 className="text-2xl font-semibold">{getHeaderTitle()}</h1>
                {displayName && (
                  <p className="text-white/80 text-sm mt-1">{displayName}</p>
                )}
              </div>
            </div>
            <p className="text-white/80 text-sm mt-2">View filtered products list</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <form className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product..."
                className="w-full rounded-lg bg-white/90 pl-9 pr-4 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
              />
            </form>

            <div className="flex gap-2">
              <button
                onClick={() => navigate(getBackPath())}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition"
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                onClick={fetchProducts}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition"
              >
                <RefreshCcw size={16} /> Refresh
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: "All", value: products.length },
          { label: "Available", value: products.filter((p) => p.isAvailable).length },
          { label: "Unavailable", value: products.filter((p) => !p.isAvailable).length },
        ].map(({ label, value }) => (
          <div
            key={label}
            className={`rounded-xl transition transform hover:scale-[1.02] ${
              filterAvailability === label ? "ring-2 ring-emerald-500" : ""
            }`}
          >
            <StatCard
              title={label}
              value={value}
              isActive={filterAvailability === label}
              onClick={() => setFilterAvailability(label)}
            />
          </div>
        ))}
        <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col items-center">
          <p className="text-sm text-gray-500">Showing</p>
          <p className="text-2xl font-bold text-gray-800">{filteredProducts.length}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg shadow border border-gray-200 bg-white">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Image</th>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Price</th>
                <th className="px-4 py-3 text-left">Available</th>
                <th className="px-4 py-3 text-left">View</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <Package className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500">No products found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product, index) => (
                  <tr
                    key={product._id || product.id || index}
                    className="hover:bg-gray-50 transition-colors border-t"
                  >
                    <td className="px-4 py-3">{index + 1}</td>
                    <td className="px-4 py-3">
                      {product.productImgUrl ? (
                        <img
                          src={
                            product.productImgUrl.startsWith("http")
                              ? product.productImgUrl
                              : `${API_URL}${product.productImgUrl}`
                          }
                          alt={product.productName}
                          className="w-14 h-14 object-cover rounded-lg shadow-sm"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium">{product.productName || product.productId || "—"}</div>
                        <div className="text-xs text-gray-500">
                          {product.productGeneric || ""} • {product.strength || ""}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-gray-500">
                        {extractName(product.category || product.getCategory) || "—"}
                        {" / "}
                        {extractName(product.subCategory || product.getSubCategory) || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {product.priceInfo ? (
                        <div className="flex flex-col">
                          <span className="font-medium">${product.priceInfo.effectivePrice}</span>
                          <span className="text-xs text-gray-500 line-through">${product.priceInfo.originalPrice}</span>
                          {product.priceInfo.discountPercentage > 0 && (
                            <span className="text-xs text-emerald-600">
                              {product.priceInfo.discountPercentage}% off
                            </span>
                          )}
                        </div>
                      ) : product.productPrice ? (
                        `$${product.productPrice}`
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full ${
                          product.isAvailable
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {product.isAvailable ? "Available" : "Unavailable"}
                      </span>
                    </td>
                    <td
                      onClick={() => navigate(`/product/${product._id || product.id}`)}
                      className="px-4 py-3 text-emerald-600 font-medium cursor-pointer hover:text-emerald-700"
                    >
                      View
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};

export default ProductFilter;
