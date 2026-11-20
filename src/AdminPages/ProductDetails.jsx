import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi, API_URL } from '../api/adminApi';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import {
  ArrowLeft,
  Tag,
  Package,
  FileText,
  AlertTriangle,
  RefreshCcw,
  Edit,
  Trash2,
  Percent,
  Store,
  Globe,
  UserCheck,
  Star,
} from 'lucide-react';
import { PageContainer, PageHeader, StatusDot } from '../components/AdminUI.jsx';

// Parse formatted text to HTML (for description field only)
const parseDescription = (text) => {
  if (!text) return '';

  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  html = html
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ')) {
        return `<span class="text-[#059669] dark:text-[#10b981]">•</span> ${trimmed.substring(2)}`;
      }
      if (/^\d+\.\s/.test(trimmed)) {
        const match = trimmed.match(/^(\d+\.\s)(.+)/);
        if (match) {
          return `<span class="font-mono font-medium text-[#171717] dark:text-[#ededed]">${match[1]}</span>${match[2]}`;
        }
      }
      return line;
    })
    .join('<br>');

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setCommentsLoading(true);

    const timeoutId = setTimeout(() => {
      setLoading(false);
      setCommentsLoading(false);
    }, 5000);

    try {
      const [productResult, commentsResult] = await Promise.allSettled([
        adminApi.getProductById(id),
        adminApi.getCommentsByProduct(id),
      ]);

      if (productResult.status === 'fulfilled') {
        const payload = productResult.value?.data || {};
        const p = payload.product || payload.data || payload;
        setProduct(p);

        if (p?.productGeneric && /^[0-9a-fA-F]{24}$/.test(p.productGeneric)) {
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
      } else {
        console.error('Failed to load product', productResult.reason);
        toast.error('Failed to load product details');
      }

      if (commentsResult.status === 'fulfilled' && commentsResult.value?.data?.success) {
        setComments(commentsResult.value.data.data || []);
      } else {
        setComments([]);
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
      setCommentsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getImageUrl = (imgUrl) => {
    if (!imgUrl) return null;
    if (typeof imgUrl === 'string') {
      return imgUrl.startsWith('http') ? imgUrl : `${API_URL}${imgUrl}`;
    }
    return null;
  };

  const calculateDiscount = () => {
    if (!product) return { percentage: 0, amount: 0, effectivePrice: 0, originalPrice: 0 };

    const originalPrice = Number(product.productPrice) || 0;
    const productDiscount = Number(product.discountPercentage) || 0;
    const subCategoryDiscount = product.subCategory?.discountPercentage || 0;
    const categoryDiscount = product.category?.discountPercentage || 0;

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
      originalPrice,
    };
  };

  const handleManageDiscount = async () => {
    if (!product) return;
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
      confirmButtonColor: '#059669',
      denyButtonColor: '#dc2626',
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
  };

  const handleDeleteProduct = async () => {
    const result = await Swal.fire({
      title: 'Delete Product',
      text: 'Are you sure you want to permanently delete this product? This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#525252',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
    });

    if (result.isConfirmed) {
      try {
        await adminApi.deleteProduct(id);
        toast.success('Product deleted successfully');
        navigate('/products-list');
      } catch (err) {
        toast.error(err?.response?.data?.message || 'Failed to delete product');
      }
    }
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
      title: 'Delete Comment',
      text: 'Are you sure you want to delete this customer comment?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#525252',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;

    try {
      const res = await adminApi.deleteComment(commentId);
      if (res?.data?.success) {
        toast.success('Comment deleted successfully');
        setComments((prevComments) => prevComments.filter((c) => c._id !== commentId));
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
            comment._id === commentId ? { ...comment, isApproved: newStatus } : comment
          )
        );
      } else {
        toast.error(res?.data?.message || 'Failed to update approval status');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update approval status');
    }
  };

  const imageUrl = getImageUrl(product?.productImgUrl);
  const discount = calculateDiscount();
  const hasDiscount = discount.percentage > 0;

  return (
    <PageContainer>
      <PageHeader
        title={product ? product.productName : 'Product details'}
        subtitle={
          product
            ? `${generic?.name || product.productGeneric || '—'}${product.strength ? ` · ${product.strength}` : ''}`
            : 'Catalog item specifications, pricing, and customer reviews'
        }
        syncing={loading}
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/products-list')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            >
              <ArrowLeft className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
              Back to products
            </button>
            {product && (
              <>
                <button
                  type="button"
                  onClick={handleManageDiscount}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
                >
                  <Percent className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                  Discount
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/products-list?edit=${id}`)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium hover:opacity-90 transition-opacity duration-150"
                >
                  <Edit className="w-4 h-4" strokeWidth={1.5} />
                  Edit product
                </button>
                <button
                  type="button"
                  onClick={handleDeleteProduct}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#dc2626] dark:text-[#e5484d] hover:bg-[#fef2f2] dark:hover:bg-[#2a1719] transition-colors duration-150"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  Delete
                </button>
              </>
            )}
          </>
        }
      />

      {loading && !product ? (
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-6 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 h-72 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325]" />
            <div className="lg:col-span-8 space-y-4">
              <div className="h-8 w-2/3 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325]" />
              <div className="grid grid-cols-2 gap-4">
                <div className="h-24 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325]" />
                <div className="h-24 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325]" />
              </div>
              <div className="h-32 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325]" />
            </div>
          </div>
        </div>
      ) : !product ? (
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-12 text-center">
          <Package className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-3" strokeWidth={1.5} />
          <p className="text-[15px] font-medium text-[#171717] dark:text-[#ededed]">
            Product not found
          </p>
          <p className="text-[13px] text-[#737373] dark:text-[#85858b] mt-1 mb-4">
            The requested product could not be located or may have been removed.
          </p>
          <button
            type="button"
            onClick={() => navigate('/products-list')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            Return to catalog
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main Product Surface */}
          <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
            {/* Summary Strip */}
            <div className="px-6 py-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <StatusDot
                  tone={product.isAvailable ? 'success' : 'danger'}
                  label={product.isAvailable ? 'Available' : 'Unavailable'}
                />
                {hasDiscount && (
                  <span className="font-mono tabular-nums text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#ecfdf5] dark:bg-[#059669]/15 text-[#059669] dark:text-[#10b981] border border-[#059669]/20">
                    {discount.percentage}% off
                  </span>
                )}
                {product.productId && (
                  <span className="font-mono text-[12px] text-[#737373] dark:text-[#85858b]">
                    ID: {product.productId}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={loadData}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors"
              >
                <RefreshCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Column: Image & Quick Metadata */}
              <div className="lg:col-span-4 p-6 border-b lg:border-b-0 lg:border-r border-neutral-900/[0.08] dark:border-white/[0.08] space-y-4">
                <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4 flex items-center justify-center h-72">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={product.productName}
                      className="max-h-60 w-auto object-contain rounded-[8px]"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center text-[#737373] dark:text-[#85858b]">
                      <Package className="w-12 h-12 mb-2" strokeWidth={1.5} />
                      <span className="text-[13px]">No image available</span>
                    </div>
                  )}
                </div>

                <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4 space-y-3">
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Product ID</p>
                    <p className="font-mono text-[13px] text-[#171717] dark:text-[#ededed] mt-0.5 break-all">
                      {product.productId || '—'}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
                    <div className="flex items-center gap-1.5 text-[12px] text-[#737373] dark:text-[#85858b]">
                      <Store className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Supplier</span>
                    </div>
                    <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {product.supplier?.name || product.getSupplier?.supplierName || product.productSuplier || '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Specifications */}
              <div className="lg:col-span-8 p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category Info */}
                  <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-3">
                      <Tag className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                      Category
                    </div>
                    <div className="space-y-2 text-[13px]">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[#737373] dark:text-[#85858b]">Main</span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.getCategory?.categoryName ||
                            product.category?.name ||
                            (typeof product.category === 'string' ? product.category : null) ||
                            '—'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[#737373] dark:text-[#85858b]">Subcategory</span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.getSubCategory?.subCategoryName ||
                            product.subCategory?.name ||
                            (typeof product.subCategory === 'string' ? product.subCategory : null) ||
                            '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing Details */}
                  <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-3">
                      <Percent className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                      Pricing details
                    </div>
                    <div className="space-y-2 text-[13px]">
                      <div className="flex justify-between items-center">
                        <span className="text-[#737373] dark:text-[#85858b]">Original price</span>
                        <span
                          className={`font-mono tabular-nums font-medium ${
                            hasDiscount
                              ? 'line-through text-[#737373] dark:text-[#85858b]'
                              : 'text-[#171717] dark:text-[#ededed]'
                          }`}
                        >
                          ৳{product.productPrice ?? '—'}
                        </span>
                      </div>
                      {hasDiscount && (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="text-[#737373] dark:text-[#85858b]">Effective price</span>
                            <span className="font-mono tabular-nums font-semibold text-[#059669] dark:text-[#10b981]">
                              ৳{discount.effectivePrice.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[#737373] dark:text-[#85858b]">Discount</span>
                            <span className="font-mono tabular-nums text-[12px] font-medium text-[#059669] dark:text-[#10b981]">
                              {discount.percentage}%
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Generic Name */}
                  <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-3">
                      <Tag className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                      Generic composition
                    </div>
                    {genericLoading ? (
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">Loading generic details...</p>
                    ) : (
                      <>
                        <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                          {generic?.name || product.productGeneric || '—'}
                        </p>
                        {(generic?.description || product.getGeneric?.genericDescription) && (
                          <p className="text-[12px] text-[#525252] dark:text-[#a1a1a6] mt-1">
                            {generic?.description || product.getGeneric?.genericDescription}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Strength & Dose */}
                  <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-3">
                      <Package className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                      Strength and dose
                    </div>
                    <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                      {product.strength || '—'}
                      {product.dose ? ` · ${product.dose}` : ''}
                    </p>
                    {product.unitType && (
                      <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-1">
                        Unit: {product.unitType}
                      </p>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-2">
                    <FileText className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                    Description
                  </div>
                  <div
                    className="text-[13px] text-[#525252] dark:text-[#a1a1a6] leading-relaxed whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{
                      __html:
                        parseDescription(product.productDescription) ||
                        '<span class="text-[#737373] dark:text-[#85858b]">No description available</span>',
                    }}
                  />
                </div>

                {/* Side Effects */}
                {product.sideEffect && (
                  <div className="rounded-[12px] border border-[#dc2626]/20 bg-[#fef2f2]/60 dark:bg-[#2a1719]/50 p-4">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#dc2626] dark:text-[#e5484d] mb-2">
                      <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
                      Side effects
                    </div>
                    <p className="text-[13px] text-[#991b1b] dark:text-[#fca5a5] leading-relaxed whitespace-pre-wrap">
                      {product.sideEffect}
                    </p>
                  </div>
                )}

                {/* Audit & SEO */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                      <UserCheck className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                      Database audit
                    </div>
                    <div className="text-[12px] text-[#525252] dark:text-[#a1a1a6] space-y-1">
                      <p>
                        <span className="text-[#737373] dark:text-[#85858b]">Created by: </span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.storeOwner?.shopName
                            ? `${product.storeOwner.shopName} (Retailer)`
                            : product.createdBy?.username || product.createdBy?.name || 'Central Admin'}
                        </span>
                      </p>
                      <p>
                        <span className="text-[#737373] dark:text-[#85858b]">Last updated by: </span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.updatedBy?.username ||
                            product.updatedBy?.name ||
                            product.editor ||
                            (product.storeOwner?.shopName
                              ? `${product.storeOwner.shopName} (Retailer)`
                              : 'Central Admin')}
                        </span>
                      </p>
                      <p>
                        <span className="text-[#737373] dark:text-[#85858b]">Sourcing: </span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.storeOwner
                            ? product.storeOwner.shopName || product.storeOwner.storeName || 'External Retailer'
                            : 'MediSynthia Central Inventory'}
                        </span>
                      </p>
                      <p>
                        <span className="text-[#737373] dark:text-[#85858b]">Created at: </span>
                        <span className="font-mono tabular-nums">
                          {new Date(product.createdAt || Date.now()).toLocaleDateString()}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                      <Globe className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                      SEO metadata
                    </div>
                    <div className="text-[12px] text-[#525252] dark:text-[#a1a1a6] space-y-1">
                      <p>
                        <span className="text-[#737373] dark:text-[#85858b]">Meta title: </span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {product.metaTitle || `${product.productName} - Buy Online | MediSynthia`}
                        </span>
                      </p>
                      <p>
                        <span className="text-[#737373] dark:text-[#85858b]">Meta description: </span>
                        <span className="line-clamp-2">
                          {product.metaDescription ||
                            product.productDescription?.slice(0, 120) ||
                            'Verified medicine online at best price on MediSynthia.'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Comments */}
          <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
                Customer comments
              </h2>
              <span className="font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
              </span>
            </div>

            {commentsLoading ? (
              <p className="text-[13px] text-[#737373] dark:text-[#85858b] py-6">
                Loading comments...
              </p>
            ) : comments.length === 0 ? (
              <p className="text-[13px] text-[#737373] dark:text-[#85858b] py-6">
                No comments for this product yet.
              </p>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div
                    key={comment._id}
                    className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                          {comment.userId?.username || comment.userId?.email || 'Anonymous'}
                        </span>
                        <StatusDot
                          tone={comment.isApproved ? 'success' : 'warning'}
                          label={comment.isApproved ? 'Approved' : 'Pending approval'}
                        />
                        <span className="font-mono tabular-nums text-[11px] text-[#737373] dark:text-[#85858b]">
                          {comment.createdAt ? new Date(comment.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={`star-${comment._id}-${idx}`}
                            className={`w-3.5 h-3.5 ${
                              idx < (comment.rating || 0)
                                ? 'text-[#d97706] fill-[#d97706]'
                                : 'text-[#d4d4d8] dark:text-[#3f3f46]'
                            }`}
                            strokeWidth={1.5}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="mt-2 text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                      {comment.content}
                    </p>

                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleApproveComment(comment._id)}
                        className="px-2.5 py-1 rounded-[8px] text-[12px] font-medium border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                      >
                        {comment.isApproved ? 'Unapprove' : 'Approve comment'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleReply(comment._id)}
                        className="px-2.5 py-1 rounded-[8px] text-[12px] font-medium text-[#059669] dark:text-[#10b981] hover:bg-[#ecfdf5] dark:hover:bg-[#059669]/10 transition-colors"
                      >
                        {activeReplyId === comment._id ? 'Cancel reply' : 'Reply'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment._id)}
                        className="px-2.5 py-1 rounded-[8px] text-[12px] font-medium text-[#dc2626] dark:text-[#e5484d] hover:bg-[#fef2f2] dark:hover:bg-[#2a1719] ml-auto transition-colors"
                      >
                        Delete
                      </button>
                    </div>

                    {comment.adminReply?.content && (
                      <div className="mt-3 border-l-2 border-[#059669] dark:border-[#10b981] bg-white dark:bg-[#19191b] p-3 rounded-r-[8px]">
                        <p className="text-[12px] font-medium text-[#059669] dark:text-[#10b981]">
                          Admin reply
                        </p>
                        <p className="text-[13px] text-[#171717] dark:text-[#ededed] mt-1">
                          {comment.adminReply.content}
                        </p>
                        {comment.adminReply.repliedAt && (
                          <p className="font-mono text-[11px] text-[#737373] dark:text-[#85858b] mt-1">
                            {new Date(comment.adminReply.repliedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}

                    {activeReplyId === comment._id && (
                      <div className="mt-3 space-y-2">
                        <textarea
                          value={replyDrafts[comment._id] || ''}
                          onChange={(e) => handleReplyChange(comment._id, e.target.value)}
                          rows={3}
                          className="w-full rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-3 text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
                          placeholder="Write an admin reply..."
                        />
                        <button
                          type="button"
                          onClick={() => handleReplySubmit(comment._id)}
                          className="px-3.5 py-2 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-medium transition-colors"
                        >
                          Send reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
};

export default ProductDetails;
