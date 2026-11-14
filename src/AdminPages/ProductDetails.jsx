import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi, API_URL } from '../api/adminApi';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Building, Tag, Tag as TagIcon, DollarSign, 
  Package, FileText, AlertTriangle, CheckCircle, XCircle,
  RefreshCcw, Edit, Trash2, Percent, TrendingDown, Store, Globe, UserCheck
} from 'lucide-react';

// Parse formatted text to HTML (for description field only)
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

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [generic, setGeneric] = useState(null);
  const [genericLoading, setGenericLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  
  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        const res = await adminApi.getProductById(id);
        const payload = res?.data || {};
        const p = payload.product || payload.data || payload;
        setProduct(p);
        
        // Fetch generic details if productGeneric is an ID
        if (p.productGeneric && /^[0-9a-fA-F]{24}$/.test(p.productGeneric)) {
          setGenericLoading(true);
          try {
            const genericRes = await adminApi.getGenericById(p.productGeneric);
            if (genericRes.data?.generic) {
              setGeneric(genericRes.data.generic);
            }
          } catch (err) {
            console.error('Failed to load generic details', err?.response || err);
          } finally {
            setGenericLoading(false);
          }
        }
      } catch (err) {
        console.error('Failed to load product', err?.response || err);
        toast.error('Failed to load product details');
      } finally {
        setLoading(false);
      }
    };
    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const res = await adminApi.getCommentsByProduct(id);
        if (res?.data?.success) {
          setComments(res.data.data || []);
        } else {
          setComments([]);
        }
      } catch (err) {
        setComments([]);
      } finally {
        setCommentsLoading(false);
      }
    };

    loadProduct();
    loadComments();
  }, [id]);

  // Helper to get image URL
  const getImageUrl = (imgUrl) => {
    if (!imgUrl) return null;
    if (typeof imgUrl === 'string') {
      return imgUrl.startsWith('http') ? imgUrl : `${API_URL}${imgUrl}`;
    }
    return null;
  };

  // Calculate discount values from product data
  const calculateDiscount = () => {
    if (!product) return { percentage: 0, amount: 0, effectivePrice: 0, originalPrice: 0 };
    
    const originalPrice = Number(product.productPrice) || 0;
    
    // Get discount from product, subCategory, or category
    const productDiscount = Number(product.discountPercentage) || 0;
    const subCategoryDiscount = product.subCategory?.discountPercentage || 0;
    const categoryDiscount = product.category?.discountPercentage || 0;
    
    // Priority: product discount > subcategory discount > category discount
    let appliedDiscount = 0;
    if (productDiscount > 0) {
      appliedDiscount = productDiscount;
    } else if (subCategoryDiscount > 0) {
      appliedDiscount = subCategoryDiscount;
    } else if (categoryDiscount > 0) {
      appliedDiscount = categoryDiscount;
    }
    
    const discountAmount = +(originalPrice * (appliedDiscount / 100)).toFixed(2);
    const effectivePrice = +(originalPrice - discountAmount).toFixed(2);
    
    return {
      percentage: appliedDiscount,
      amount: discountAmount,
      effectivePrice,
      originalPrice
    };
  };

  const handleToggleReply = (commentId) => {
    setActiveReplyId((prev) => (prev === commentId ? null : commentId));
  };

  const handleReplyChange = (commentId, value) => {
    setReplyDrafts((prev) => ({ ...prev, [commentId]: value }));
  };

  const handleReplySubmit = async (commentId) => {
    const draft = (replyDrafts[commentId] || '').trim();
    if (!draft) {
      toast.error('Please write a reply first');
      return;
    }

    try {
      const res = await adminApi.replyToComment(commentId, { content: draft });
      if (res?.data?.success) {
        toast.success('Reply sent');
        setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
        setActiveReplyId(null);
        
        // Update comments locally with the new reply
        setComments((prevComments) =>
          prevComments.map((comment) =>
            comment._id === commentId
              ? {
                  ...comment,
                  adminReply: res.data.data?.adminReply || {
                    content: draft,
                    repliedAt: new Date().toISOString(),
                  },
                }
              : comment
          )
        );
      } else {
        toast.error(res?.data?.message || 'Failed to send reply');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send reply');
    }
  };

  const handleDeleteComment = async (commentId) => {
    const result = await Swal.fire({
      title: 'Delete Comment?',
      text: 'Are you sure you want to delete this customer comment?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    try {
      const res = await adminApi.deleteComment(commentId);
      if (res?.data?.success) {
        toast.success('Comment deleted successfully');
        setComments((prevComments) => prevComments.filter(c => c._id !== commentId));
      } else {
        toast.error(res?.data?.message || 'Failed to delete comment');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete comment');
    }
  };

  const handleToggleApproveComment = async (commentId) => {
    try {
      const res = await adminApi.toggleApproveComment(commentId);
      if (res?.data?.success) {
        const newStatus = res.data.data?.isApproved;
        toast.success(newStatus ? 'Comment approved' : 'Comment unapproved');
        setComments((prevComments) =>
          prevComments.map((comment) =>
            comment._id === commentId
              ? { ...comment, isApproved: newStatus }
              : comment
          )
        );
      } else {
        toast.error(res?.data?.message || 'Failed to update approval status');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update approval status');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[400px] gap-4">
        <Package className="w-16 h-16 text-gray-300" />
        <p className="text-xl text-gray-500">Product not found</p>
        <button 
          onClick={() => navigate('/products-list')}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </button>
      </div>
    );
  }

  const imageUrl = getImageUrl(product.productImgUrl);
  const discount = calculateDiscount();
  const hasDiscount = discount.percentage > 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-6xl mx-auto mt-6 mb-10 px-4 sm:px-6"
    >
      {/* Header with Back Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <button
          onClick={() => navigate('/products-list')}
          className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-all duration-200 font-medium shadow-sm hover:shadow-md w-fit"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </button>
        
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={async () => {
              const currentPct = Number(product.discountPercentage) || 0;
              const result = await Swal.fire({
                title: 'Manage Product Discount',
                input: 'number',
                inputLabel: 'Discount Percentage (0 - 100%)',
                inputValue: currentPct,
                inputAttributes: { min: 0, max: 100, step: 0.5 },
                showCancelButton: true,
                showDenyButton: currentPct > 0,
                confirmButtonText: 'Save Discount',
                denyButtonText: 'Remove Discount',
                confirmButtonColor: '#10b981',
                denyButtonColor: '#ef4444',
                inputValidator: (value) => {
                  const num = Number(value);
                  if (value === '' || isNaN(num) || num < 0 || num > 100) {
                    return 'Please enter a valid percentage between 0 and 100';
                  }
                },
              });

              if (result.isConfirmed) {
                try {
                  const res = await adminApi.updateProductDiscount(id, Number(result.value));
                  if (res.data?.product) {
                    setProduct((prev) => ({ ...prev, discountPercentage: res.data.product.discountPercentage }));
                  }
                  toast.success(res.data?.message || 'Product discount updated');
                } catch (err) {
                  toast.error(err?.response?.data?.message || 'Failed to update discount');
                }
              } else if (result.isDenied) {
                try {
                  const res = await adminApi.removeProductDiscount(id);
                  if (res.data?.product) {
                    setProduct((prev) => ({ ...prev, discountPercentage: 0 }));
                  }
                  toast.success(res.data?.message || 'Product discount removed');
                } catch (err) {
                  toast.error(err?.response?.data?.message || 'Failed to remove discount');
                }
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-all duration-200 font-medium shadow-md hover:shadow-lg"
          >
            <Percent className="w-4 h-4" /> Discount
          </button>
          <button
            onClick={() => navigate(`/products-list?edit=${id}`)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all duration-200 font-medium shadow-md hover:shadow-lg"
          >
            <Edit className="w-4 h-4" /> Edit
          </button>
          <button
            onClick={async () => {
              const result = await Swal.fire({
                title: 'Delete Product?',
                text: 'Are you sure you want to permanently delete this product? This action cannot be undone.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#6b7280',
                confirmButtonText: 'Yes, Delete',
                cancelButtonText: 'Cancel',
              });

              if (result.isConfirmed) {
                try {
                  await adminApi.deleteProduct(id);
                  Swal.fire({
                    title: 'Deleted!',
                    text: 'Product deleted successfully',
                    icon: 'success',
                    confirmButtonColor: '#10b981',
                  });
                  toast.success('Product deleted successfully');
                  navigate('/products-list');
                } catch (err) {
                  toast.error(err?.response?.data?.message || 'Failed to delete product');
                }
              }
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all duration-200 font-medium shadow-md hover:shadow-lg"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        {/* Product Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 p-6 text-white">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">{product.productName}</h1>
              <p className="text-white/90 mt-2 text-lg flex items-center gap-2">
                {product.productGeneric || '—'} • <span className="font-medium">{product.strength} </span>
              </p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold shadow-lg ${
              product.isAvailable 
                ? 'bg-white/20 backdrop-blur-sm text-white' 
                : 'bg-red-500 text-white'
            }`}>
              {product.isAvailable ? (
                <>
                  <CheckCircle className="w-4 h-4" /> Available
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" /> Unavailable
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          {/* Image Section */}
          <div className="lg:col-span-4 bg-gradient-to-b from-gray-50 to-gray-100 p-6 lg:border-r border-gray-200">
            {imageUrl ? (
              <div className="relative">
                {/* Discount Badge */}
                {hasDiscount && (
                  <motion.div 
                    initial={{ scale: 0, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="absolute -top-4 -right-4 z-10"
                  >
                    <div className="flex items-center gap-1.5 px-4 py-2 bg-red-500 text-white rounded-full shadow-xl">
                      
                      <span className="font-bold text-lg">{discount.percentage}% OFF</span>
                    </div>
                  </motion.div>
                )}
                <img
                  src={imageUrl}
                  alt={product.productName}
                  className="w-full h-72 object-contain rounded-2xl shadow-lg bg-white p-4"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://via.placeholder.com/400x400?text=No+Image';
                  }}
                />
              </div>
            ) : (
              <div className="w-full h-72 bg-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-500">
                <Package className="w-20 h-20 mb-3" />
                <span className="text-lg font-medium">No Image Available</span>
              </div>
            )}

            {/* Quick Info Card */}
            <div className="mt-6 space-y-3">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <span className="text-gray-500 text-xs uppercase tracking-wide font-semibold">Product ID</span>
                <p className="font-mono font-medium text-gray-800 mt-1 break-all">{product.productId  || '—'}</p>
              </div>

             

              {/* Supplier Card */}
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 text-gray-500 text-xs uppercase tracking-wide font-semibold mb-2">
                  <Store className="w-4 h-4" /> Supplier
                </div>
                <p className="text-gray-800 font-medium">
                  {product.supplier?.name ||
                   '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="lg:col-span-8 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category Info */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-100">
                <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                  <Tag className="w-5 h-5 text-blue-600" /> Category
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Main:</span>
                    <span className="font-medium text-gray-800 bg-white px-2 py-1 rounded-lg border border-blue-100">
                      {product.getCategory?.categoryName ||
                       product.category?.name ||
                       product.category ||
                       '—'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Sub:</span>
                    <span className="font-medium text-gray-800 bg-white px-2 py-1 rounded-lg border border-blue-100">
                      {product.getSubCategory?.subCategoryName ||
                       product.subCategory?.name ||
                       product.subCategory ||
                       '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pricing Details */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 p-5 rounded-xl border border-amber-100">
                <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                  <DollarSign className="w-5 h-5 text-amber-600" /> Pricing Details
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Original Price:</span>
                    <span className={`font-medium ${hasDiscount ? 'line-through text-gray-400' : ''}`}>
                      ৳{product.productPrice || '—'}
                    </span>
                  </div>
                  {hasDiscount && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Effective Price:</span>
                        <span className="font-bold text-red-600">৳{discount.effectivePrice.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Discount:</span>
                        <span className="font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                          {discount.percentage}%
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Generic Name */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-5 rounded-xl border border-purple-100">
                <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                  <TagIcon className="w-5 h-5 text-purple-600" /> Generic Name
                </h3>
                {genericLoading ? (
                  <div className="flex items-center gap-2 text-gray-500">
                    <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                    <span>Loading generic...</span>
                  </div>
                ) : (
                  <>
                    <p className="text-gray-700 font-medium">
                      {generic?.name || product.productGeneric || '—'}
                    </p>
                    {(generic?.description || product.getGeneric?.genericDescription) && (
                      <p className="text-sm text-gray-500 mt-1">
                        {generic?.description || product.getGeneric?.genericDescription}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Strength & Dose */}
              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 p-5 rounded-xl border border-cyan-100">
                <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                  <Package className="w-5 h-5 text-cyan-600" /> Strength & Dose
                </h3>
                <div className="space-y-1">
                  <p className="text-gray-700">
                    <span className="font-medium">{product.strength} • {product.dose}</span>
                  </p>
                  {product.unitType && (
                    <p className="text-sm text-gray-500">Unit: {product.unitType}</p>
                  )}
                </div>
              </div>

              {/* Description - WITH Formatting */}
              <div className="md:col-span-2 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-3">
                  <FileText className="w-5 h-5 text-emerald-600" /> Description
                </h3>
                <div 
                  className="text-gray-600 leading-relaxed whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: parseDescription(product.productDescription) || '<span class="text-gray-400">No description available</span>' }}
                />
              </div>

              {/* Side Effects - WITHOUT Formatting (plain text only) */}
              {product.sideEffect && (
                <div className="md:col-span-2 bg-gradient-to-br from-red-50 to-orange-50 p-5 rounded-xl border border-red-200">
                  <h3 className="flex items-center gap-2 font-semibold text-red-800 mb-3">
                    <AlertTriangle className="w-5 h-5" /> Side Effects
                  </h3>
                  <p className="text-red-700 leading-relaxed whitespace-pre-wrap">
                    {product.sideEffect}
                  </p>
                </div>
              )}

              {/* Sourcing, Editor Audit & Dynamic SEO (Criteria 16 & 28) */}
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Editor & Sourcing Info */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-2">
                  <h3 className="flex items-center gap-2 font-bold text-gray-800 text-xs uppercase tracking-wider">
                    <UserCheck className="w-4 h-4 text-emerald-600" /> Database Audit & Editor Info
                  </h3>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>
                      <span className="text-gray-400">Created By: </span>
                      <strong className="text-gray-900">
                        {product.storeOwner?.shopName ? `${product.storeOwner.shopName} (Retailer)` : (product.createdBy?.username || product.createdBy?.name || 'Central Admin')}
                      </strong>
                    </p>
                    <p>
                      <span className="text-gray-400">Last Updated By: </span>
                      <strong className="text-gray-900">
                        {product.updatedBy?.username || product.updatedBy?.name || product.editor || (product.storeOwner?.shopName ? `${product.storeOwner.shopName} (Retailer)` : 'Central Admin')}
                      </strong>
                    </p>
                    <p>
                      <span className="text-gray-400">Store Sourcing: </span>
                      <strong className="text-gray-900">
                        {product.storeOwner ? `${product.storeOwner.shopName || product.storeOwner.storeName || 'External Retailer'}` : 'MediSynthia Central Inventory'}
                      </strong>
                    </p>
                    <p>
                      <span className="text-gray-400">Created At: </span>
                      <span>{new Date(product.createdAt || Date.now()).toLocaleDateString()}</span>
                    </p>
                  </div>
                </div>

                {/* Dynamic SEO Card */}
                <div className="bg-cyan-50/50 p-4 rounded-xl border border-cyan-200 space-y-2">
                  <h3 className="flex items-center gap-2 font-bold text-cyan-900 text-xs uppercase tracking-wider">
                    <Globe className="w-4 h-4 text-cyan-600" /> Dynamic SEO Metadata
                  </h3>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>
                      <span className="text-gray-400">Meta Title: </span>
                      <span className="font-medium text-gray-900">
                        {product.metaTitle || `${product.productName} - Buy Online | MediSynthia`}
                      </span>
                    </p>
                    <p>
                      <span className="text-gray-400">Meta Description: </span>
                      <span className="text-gray-700 line-clamp-2">
                        {product.metaDescription || product.productDescription?.slice(0, 120) || 'Verified medicine online at best price on MediSynthia.'}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <div className="border-t border-gray-200 bg-white px-6 py-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Customer Comments</h3>

          {commentsLoading ? (
            <div className="flex items-center gap-2 text-gray-500">
              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
              <span>Loading comments...</span>
            </div>
          ) : comments.length === 0 ? (
            <p className="text-gray-500">No comments for this product yet.</p>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment._id} className="border rounded-xl p-4 bg-gray-50">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-gray-800">
                        {comment.userId?.username || comment.userId?.email || 'Anonymous'}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          comment.isApproved
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {comment.isApproved ? 'Approved' : 'Pending Approval'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {comment.createdAt ? new Date(comment.createdAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: comment.rating || 0 }).map((_, idx) => (
                        <span key={`filled-${comment._id}-${idx}`} className="text-yellow-400">★</span>
                      ))}
                      {Array.from({ length: 5 - (comment.rating || 0) }).map((_, idx) => (
                        <span key={`empty-${comment._id}-${idx}`} className="text-gray-300">★</span>
                      ))}
                    </div>
                  </div>

                  <p className="mt-2 text-gray-700">{comment.content}</p>

                  <div className="mt-4">
                    <div className="flex items-center gap-3 mb-3 flex-wrap">
                      <button
                        onClick={() => handleToggleApproveComment(comment._id)}
                        className={`text-sm font-semibold px-2.5 py-1 rounded-lg border transition ${
                          comment.isApproved
                            ? 'border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100'
                            : 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                        }`}
                      >
                        {comment.isApproved ? 'Unapprove' : 'Approve Comment'}
                      </button>
                      <button
                        onClick={() => handleToggleReply(comment._id)}
                        className="text-sm font-medium text-emerald-600 hover:text-emerald-700 px-2 py-1 rounded hover:bg-emerald-50 transition"
                      >
                        {activeReplyId === comment._id ? 'Cancel Reply' : 'Reply'}
                      </button>
                      <button
                        onClick={() => handleDeleteComment(comment._id)}
                        className="text-sm font-medium text-red-600 hover:text-red-700 ml-auto px-2 py-1 rounded hover:bg-red-50 transition"
                      >
                        Delete
                      </button>
                    </div>

                    {comment.adminReply?.content && (
                      <div className="mt-3 border-l-4 border-emerald-500 bg-emerald-50 p-3 rounded">
                        <p className="text-sm text-emerald-800 font-medium">Admin Reply</p>
                        <p className="text-sm text-emerald-700 mt-1">{comment.adminReply.content}</p>
                        {comment.adminReply.repliedAt && (
                          <p className="text-xs text-emerald-600 mt-1">
                            {new Date(comment.adminReply.repliedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}

                    {activeReplyId === comment._id && (
                      <div className="mt-3">
                        <textarea
                          value={replyDrafts[comment._id] || ''}
                          onChange={(e) => handleReplyChange(comment._id, e.target.value)}
                          rows={3}
                          className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-emerald-500"
                          placeholder="Write an admin reply..."
                        />
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            onClick={() => handleReplySubmit(comment._id)}
                            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                          >
                            Send Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-3">
          <button
            onClick={() => navigate('/products-list')}
            className="flex items-center gap-2 text-gray-600 hover:text-emerald-600 transition font-medium"
          >
            <RefreshCcw className="w-4 h-4" /> Refresh
          </button>
          <span className="text-sm text-gray-500">
            Last updated: {new Date().toLocaleDateString()}
          </span>
        </div>
      </div>
    </motion.section>
  );
};

export default ProductDetails;
