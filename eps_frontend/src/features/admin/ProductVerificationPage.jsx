import { useEffect, useMemo, useState } from 'react'
import { Check, CheckCircle2, ChevronRight, Filter, Plus, RefreshCw, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { createProduct, getProducts, verifyProduct } from '../../services/authApi'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

const initialProducts = [
  { productId: 1, sku: 'EPS-LT-01', productName: '14-inch Business Laptop', brand: 'Lenovo ThinkPad', categoryId: 1, price: 89900, minimumStock: 10, reorderLevel: 5, verified: true, status: 'ACTIVE' },
  { productId: 2, sku: 'EPS-MB-02', productName: 'MacBook Air 15-inch', brand: 'Apple', categoryId: 1, price: 129900, minimumStock: 8, reorderLevel: 3, verified: true, status: 'ACTIVE' },
  { productId: 3, sku: 'EPS-SW-03', productName: 'Microsoft 365 E5 Suite', brand: 'Microsoft', categoryId: 2, price: 18450, minimumStock: 100, reorderLevel: 20, verified: true, status: 'ACTIVE' },
  { productId: 4, sku: 'EPS-MN-04', productName: '27-inch 4K USB-C Monitor', brand: 'Dell UltraSharp', categoryId: 3, price: 48900, minimumStock: 15, reorderLevel: 5, verified: true, status: 'ACTIVE' },
  { productId: 5, sku: 'EPS-HS-05', productName: 'EPS Pro ANC Headset', brand: 'Sony', categoryId: 3, price: 15000, minimumStock: 5, reorderLevel: 2, verified: false, status: 'PENDING' },
  { productId: 6, sku: 'EPS-DK-06', productName: 'Thunderbolt 4 Docking Station', brand: 'Anker', categoryId: 3, price: 16500, minimumStock: 12, reorderLevel: 4, verified: false, status: 'PENDING' },
]

function ProductVerificationPage({ onNavigate }) {
  const [products, setProducts] = useState(initialProducts)
  const [isLoading, setIsLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL') // ALL, PENDING, VERIFIED
  const [actionNotice, setActionNotice] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [newProduct, setNewProduct] = useState({
    productName: '',
    sku: '',
    brand: '',
    price: '',
    categoryId: 1,
    unit: 'PCS',
    minimumStock: 5,
    reorderLevel: 2,
    description: '',
  })

  // Fetch live products
  const fetchProductList = async () => {
    setIsLoading(true)
    try {
      const data = await getProducts()
      if (Array.isArray(data) && data.length > 0) {
        setProducts(data)
      }
    } catch {
      // Keep initial seed
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProductList()
  }, [])

  // Toggle Verification Handler
  const handleToggleVerification = async (productId, currentVerified) => {
    const nextVerified = !currentVerified
    try {
      await verifyProduct(productId, nextVerified)
    } catch {
      // Local optimistic update keeps prototype resilient
    }

    setProducts((current) =>
      current.map((item) =>
        item.productId === productId
          ? { ...item, verified: nextVerified, status: nextVerified ? 'ACTIVE' : 'PENDING' }
          : item
      )
    )

    setActionNotice(
      nextVerified
        ? `Product #${productId} has been verified and added to the official employee catalog.`
        : `Product #${productId} marked as unverified (pending review).`
    )
    setTimeout(() => setActionNotice(''), 5000)
  }

  // Handle Add Product Submit
  const handleAddProduct = async (e) => {
    e.preventDefault()
    const productPayload = {
      ...newProduct,
      price: Number(newProduct.price),
      sku: newProduct.sku || `EPS-SKU-${Date.now().toString().slice(-4)}`,
      verified: false,
      status: 'PENDING',
    }

    try {
      const created = await createProduct(productPayload)
      setProducts((current) => [created || { ...productPayload, productId: Date.now() }, ...current])
    } catch {
      setProducts((current) => [{ ...productPayload, productId: Date.now() }, ...current])
    }

    setShowAddModal(false)
    setActionNotice(`Submitted "${productPayload.productName}" for admin verification.`)
    setNewProduct({
      productName: '',
      sku: '',
      brand: '',
      price: '',
      categoryId: 1,
      unit: 'PCS',
      minimumStock: 5,
      reorderLevel: 2,
      description: '',
    })
  }

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesFilter =
        filter === 'ALL'
          ? true
          : filter === 'PENDING'
          ? !product.verified || product.status === 'PENDING'
          : product.verified && product.status !== 'PENDING'

      const term = search.toLowerCase()
      const matchesSearch =
        (product.productName || '').toLowerCase().includes(term) ||
        (product.sku || '').toLowerCase().includes(term) ||
        (product.brand || '').toLowerCase().includes(term)

      return matchesFilter && matchesSearch
    })
  }, [products, filter, search])

  const pendingCount = products.filter((p) => !p.verified || p.status === 'PENDING').length

  return (
    <div className="product-verification-page">
      {/* Heading */}
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Postman Item 5.2</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Product Catalog Verification</h1>
          <p>
            Verify submitted vendor items and hardware specs before publishing to the enterprise procurement catalog.
          </p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={fetchProductList} disabled={isLoading}>
            <RefreshCw size={15} className={isLoading ? 'spin-icon' : ''} /> Refresh
          </button>
          <button className="primary-button" type="button" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Submit New Product
          </button>
        </div>
      </div>

      {/* Notice Banner */}
      {actionNotice && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice('')}><X size={15} /></button>
        </div>
      )}

      {/* Filter Row */}
      <div className="filter-row" style={{ alignItems: 'center' }}>
        <div className="inner-search">
          <Search size={16} />
          <input
            placeholder="Search by Product name, Brand, or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="tab-pill-group">
          <button
            className={`tab-pill ${filter === 'ALL' ? 'active' : ''}`}
            type="button"
            onClick={() => setFilter('ALL')}
          >
            All Products ({products.length})
          </button>
          <button
            className={`tab-pill ${filter === 'PENDING' ? 'active' : ''}`}
            type="button"
            onClick={() => setFilter('PENDING')}
          >
            Pending Verification ({pendingCount})
          </button>
          <button
            className={`tab-pill ${filter === 'VERIFIED' ? 'active' : ''}`}
            type="button"
            onClick={() => setFilter('VERIFIED')}
          >
            Verified ({products.length - pendingCount})
          </button>
        </div>
      </div>

      {/* Products Table Card */}
      <section className="content-panel">
        <div className="verification-table">
          <div className="v-table-head">
            <span>Product Details</span>
            <span>SKU & Brand</span>
            <span>Unit Price</span>
            <span>Stock / Reorder</span>
            <span>Verification Status</span>
            <span style={{ textAlign: 'right' }}>Action</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="catalog-loading" style={{ margin: '20px 0' }}>
              No products found matching your filter criteria.
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isVerified = Boolean(p.verified && p.status !== 'PENDING')
              return (
                <div className="v-table-row" key={p.productId || p.sku}>
                  <div>
                    <strong>{p.productName}</strong>
                    <small>ID: #{p.productId} · Category {p.categoryId || 1}</small>
                  </div>
                  <div>
                    <span className="sku-badge">{p.sku || 'N/A'}</span>
                    <small style={{ color: '#7b8b83', marginTop: '2px', display: 'block' }}>{p.brand || 'Generic'}</small>
                  </div>
                  <strong>{money(p.price)}</strong>
                  <div>
                    <span style={{ fontSize: '12px', color: '#2d4b41' }}>Min: {p.minimumStock || 0}</span>
                    <small style={{ color: '#889890', display: 'block' }}>Reorder @ {p.reorderLevel || 1}</small>
                  </div>
                  <div>
                    {isVerified ? (
                      <span className="status-badge status-approved">
                        <span /> Verified
                      </span>
                    ) : (
                      <span className="status-badge status-pending_approval">
                        <span /> Pending Review
                      </span>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {isVerified ? (
                      <button
                        className="quiet-button sm-button"
                        type="button"
                        onClick={() => handleToggleVerification(p.productId, true)}
                        title="Revoke Verification"
                      >
                        <X size={14} /> Unverify
                      </button>
                    ) : (
                      <button
                        className="primary-button sm-button"
                        type="button"
                        onClick={() => handleToggleVerification(p.productId, false)}
                        title="Verify Product"
                      >
                        <Check size={14} /> Verify
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="modal-backdrop">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2>Submit Product for Verification</h2>
              <button type="button" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddProduct} className="modal-form">
              <label>
                Product Name
                <input
                  required
                  placeholder="e.g. Dell UltraSharp 32-inch 4K"
                  value={newProduct.productName}
                  onChange={(e) => setNewProduct({ ...newProduct, productName: e.target.value })}
                />
              </label>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label>
                  Brand
                  <input
                    required
                    placeholder="e.g. Dell"
                    value={newProduct.brand}
                    onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                  />
                </label>
                <label>
                  SKU (Stock Keeping Unit)
                  <input
                    placeholder="e.g. EPS-MN-32"
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label>
                  Price (INR)
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 45000"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  />
                </label>
                <label>
                  Unit
                  <select
                    value={newProduct.unit}
                    onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                  >
                    <option value="PCS">PCS (Pieces)</option>
                    <option value="SEATS">SEATS (Licenses)</option>
                    <option value="BOX">BOX (Pack)</option>
                  </select>
                </label>
              </div>

              <label>
                Description
                <textarea
                  rows="3"
                  placeholder="Specs and procurement details..."
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button className="primary-button" type="submit">
                  Submit Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProductVerificationPage
