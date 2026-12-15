import { useEffect, useMemo, useState } from 'react'
import { Check, LayoutGrid, Plus, Search, ShoppingBag, Tag } from 'lucide-react'
import { getCatalog } from '../../services/authApi'

const sampleCategories = [
  { categoryId: 'all', categoryName: 'All products' },
  { categoryId: 'software', categoryName: 'Software' },
  { categoryId: 'laptops', categoryName: 'Laptops' },
  { categoryId: 'computers', categoryName: 'Computers' },
  { categoryId: 'accessories', categoryName: 'Computer accessories' },
]

const sampleProducts = [
  { productId: 'p1', sku: 'EPS-SW-01', productName: 'Business Productivity Suite', brand: 'Microsoft 365', price: 18450, unit: 'per seat / year', supplierName: 'Microsoft India', verified: true, categoryId: 'software' },
  { productId: 'p2', sku: 'EPS-LT-02', productName: '14-inch Business Laptop', brand: 'Lenovo ThinkPad', price: 89900, unit: 'per unit', supplierName: 'Dell India Pvt Ltd', verified: true, categoryId: 'laptops' },
  { productId: 'p3', sku: 'EPS-LT-03', productName: 'MacBook Air 15-inch', brand: 'Apple', price: 129900, unit: 'per unit', supplierName: 'Apple India Retail', verified: true, categoryId: 'laptops' },
  { productId: 'p4', sku: 'EPS-PC-04', productName: 'Small Form Desktop Computer', brand: 'Dell OptiPlex', price: 64900, unit: 'per unit', supplierName: 'Dell India Pvt Ltd', verified: true, categoryId: 'computers' },
  { productId: 'p5', sku: 'EPS-MN-05', productName: '27-inch 4K USB-C Monitor', brand: 'Dell UltraSharp', price: 48900, unit: 'per unit', supplierName: 'Dell India Pvt Ltd', verified: true, categoryId: 'accessories' },
  { productId: 'p6', sku: 'EPS-DK-06', productName: 'USB-C Docking Station', brand: 'Anker', price: 14900, unit: 'per unit', supplierName: 'Zoho Corporation', verified: false, categoryId: 'accessories' },
]

const displayCategoryName = (categoryName) => {
  const normalizedName = String(categoryName || '').trim().toLowerCase()
  return normalizedName === 'laptop' || normalizedName === 'laptops' ? 'Laptops' : categoryName
}

const formatPrice = (price) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(Number(price || 0))

function CatalogPage({ onNavigate }) {
  const [categories, setCategories] = useState(sampleCategories)
  const [products, setProducts] = useState(sampleProducts)
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [usingSampleData, setUsingSampleData] = useState(false)

  useEffect(() => {
    let isCurrent = true
    getCatalog()
      .then((catalog) => {
        if (!isCurrent) return
        const liveCategories = catalog.categories?.filter((category) => category.status !== 'INACTIVE').map((category) => ({
          ...category,
          categoryName: displayCategoryName(category.categoryName),
        })) || []
        const liveCategoryIds = new Set(liveCategories.map((category) => String(category.categoryId)))
        const liveProducts = catalog.products?.filter((product) => {
          return product.status !== 'INACTIVE' && (!liveCategoryIds.size || liveCategoryIds.has(String(product.categoryId)))
        }) || []
        if (liveCategories.length || liveProducts.length) {
          setCategories([{ categoryId: 'all', categoryName: 'All products' }, ...liveCategories])
          setProducts(liveProducts)
        } else {
          setUsingSampleData(true)
        }
      })
      .catch(() => setUsingSampleData(true))
      .finally(() => setIsLoading(false))
    return () => { isCurrent = false }
  }, [])

  const categoryName = (categoryId) => categories.find((c) => String(c.categoryId) === String(categoryId))?.categoryName || 'General'

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = activeCategory === 'all' || String(product.categoryId) === String(activeCategory)
    const searchable = `${product.productName || ''} ${product.brand || ''} ${product.sku || ''} ${product.supplierName || ''}`.toLowerCase()
    return matchesCategory && searchable.includes(search.trim().toLowerCase())
  }), [activeCategory, products, search])

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <div className="catalog-directory">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><ShoppingBag size={14} /> Approved Product Directory</span>
          <h1 style={{ marginTop: '8px' }}>Enterprise Procurement Catalog</h1>
          <p>Browse verified product names, SKUs, and contract pricing without visual clutter.</p>
        </div>
        <div className="heading-actions">
          {selectedIds.length > 0 && (
            <span className="soft-pill">{selectedIds.length} selected</span>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate?.('raise-request')}
          >
            <Plus size={16} /> Raise Request
          </button>
        </div>
      </div>

      {usingSampleData && (
        <div className="alert alert-info">
          Showing sample product names. Start the EPS backend API to sync your live PostgreSQL product master.
        </div>
      )}

      <section className="card mb-4">
        <div className="catalog-filter-bar">
          <div className="inner-search" style={{ flex: '1 1 280px' }}>
            <Search size={16} />
            <input
              className="form-control"
              style={{ border: 0, background: 'transparent', height: 'auto', padding: 0 }}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product names, brands, or SKUs..."
              aria-label="Search product names"
            />
          </div>

          <div className="nav-pills" role="tablist" aria-label="Product categories">
            <span className="catalog-cat-icon"><LayoutGrid size={15} /></span>
            {categories.map((category) => (
              <button
                key={category.categoryId}
                type="button"
                className={`nav-link ${String(activeCategory) === String(category.categoryId) ? 'active' : ''}`}
                onClick={() => setActiveCategory(category.categoryId)}
              >
                {category.categoryName}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{activeCategory === 'all' ? 'All Categories' : categoryName(activeCategory)}</p>
            <h2>Product Names ({visibleProducts.length})</h2>
          </div>
        </div>

        {isLoading ? (
          <div className="catalog-loading">Loading catalog product list...</div>
        ) : visibleProducts.length === 0 ? (
          <div className="empty-inline-state">
            <Tag size={22} />
            <strong>No matching product names</strong>
            <p>Try clearing the category filter or searching by another product keyword.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover table-striped">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Brand / Supplier</th>
                  <th>Category</th>
                  <th>SKU</th>
                  <th>Unit Price</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const isAdded = selectedIds.includes(product.productId)
                  const verified = product.verified !== false && product.status !== 'PENDING'
                  return (
                    <tr key={product.productId}>
                      <td>
                        <div className="catalog-name-cell">
                          <strong>{product.productName}</strong>
                        </div>
                      </td>
                      <td>
                        <span>{product.brand || 'Standard'}</span>
                        {product.supplierName && (
                          <small className="catalog-subline">{product.supplierName}</small>
                        )}
                      </td>
                      <td>{categoryName(product.categoryId)}</td>
                      <td><span className="sku-badge">{product.sku || `SKU-${product.productId}`}</span></td>
                      <td className="num">
                        <strong>{formatPrice(product.price)}</strong>
                        <small className="catalog-subline">{product.unit || 'per unit'}</small>
                      </td>
                      <td>
                        <span className={`badge ${verified ? 'st-approved' : 'st-pending'}`}>
                          {verified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${isAdded ? 'btn-primary' : 'btn-outline-secondary'}`}
                          onClick={() => toggleSelect(product.productId)}
                        >
                          {isAdded ? <><Check size={14} /> Shortlisted</> : <><Plus size={14} /> Select</>}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default CatalogPage
