import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useMemo, useState } from 'react'
import { Check, LayoutGrid, Plus, Search, ShoppingBag, Tag } from 'lucide-react'
import { getCatalog } from '../../services/authApi'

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
  const [categories, setCategories] = useState([{ categoryId: 'all', categoryName: 'All products' }])
  const [products, setProducts] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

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
        setCategories([{ categoryId: 'all', categoryName: 'All products' }, ...liveCategories])
        setProducts(liveProducts)
      })
      .catch(() => setErrorMsg('Unable to load catalog from backend API.'))
      .finally(() => { if (isCurrent) setIsLoading(false) })
    return () => { isCurrent = false }
  }, [])

  const categoryName = (categoryId) => categories.find((c) => String(c.categoryId) === String(categoryId))?.categoryName || 'General'

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = activeCategory === 'all' || String(product.categoryId) === String(activeCategory)
    const searchable = `${product.productName || ''} ${product.brand || ''} ${product.sku || ''} ${product.supplierName || ''}`.toLowerCase()
    return matchesCategory && searchable.includes(search.trim().toLowerCase())
  }), [activeCategory, products, search])

  const selectForRequest = (product) => {
    setSelectedIds((prev) => (prev.includes(product.productId) ? prev : [...prev, product.productId]))
    try {
      localStorage.setItem('eps-raise-prefill', JSON.stringify({
        productId: product.productId,
        category: categoryName(product.categoryId),
        title: product.productName,
        unitPrice: product.price,
      }))
    } catch {
      // ignore
    }
    onNavigate?.('raise-request')
  }

  return (
    <div className="catalog-directory">
      <div className="page-heading">
        <div>
          <span className="admin-badge-pill"><ShoppingBag size={14} /> Approved Product Directory</span>
          <h1 style={{ marginTop: '8px' }}>Enterprise Procurement Catalog</h1>
          <p>Browse item codes, categories, unit prices, vendors, and stock status from your live PostgreSQL master.</p>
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

      {errorMsg && <div className="alert alert-warning">{errorMsg}</div>}

      <section className="card mb-4">
        <div className="catalog-filter-bar">
          <div className="inner-search" style={{ flex: '1 1 280px' }}>
            <Search size={16} />
            <input
              className="form-control"
              style={{ border: 0, background: 'transparent', height: 'auto', padding: 0 }}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search item code, product name, brand, or vendor..."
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
            <h2>Verified Catalog Items ({visibleProducts.length})</h2>
          </div>
        </div>

        {isLoading ? (
          <LoadingSkeleton variant="rows" label="Loading products" />
        ) : visibleProducts.length === 0 ? (
          <div className="empty-inline-state">
            <Tag size={22} />
            <strong>No matching products</strong>
            <p>Try clearing the category filter or searching by another keyword.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover table-striped">
              <thead>
                <tr>
                  <th>Item Code</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Vendor</th>
                  <th>Unit Price</th>
                  <th>Stock Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const isAdded = selectedIds.includes(product.productId)
                  const verified = product.verified !== false && product.status !== 'PENDING'
                  const stockQty = product.minimumStock ?? 5
                  return (
                    <tr key={product.productId}>
                      <td><span className="sku-badge">{product.sku || `SKU-${product.productId}`}</span></td>
                      <td>
                        <div className="catalog-name-cell">
                          <strong>{product.productName}</strong>
                          {product.brand && <small className="catalog-subline">{product.brand}</small>}
                        </div>
                      </td>
                      <td>{categoryName(product.categoryId)}</td>
                      <td>{product.supplierName || 'Approved Vendor'}</td>
                      <td className="num">
                        <strong>{formatPrice(product.price)}</strong>
                        <small className="catalog-subline">{product.unit || 'per unit'}</small>
                      </td>
                      <td>
                        <span className={`badge ${verified ? 'st-approved' : 'st-pending'}`}>
                          {verified ? `In Stock (${stockQty}+ min)` : 'Pending Verification'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${isAdded ? 'btn-primary' : 'btn-outline-secondary'}`}
                          onClick={() => selectForRequest(product)}
                        >
                          {isAdded ? <><Check size={14} /> Added</> : <><Plus size={14} /> Order / Request</>}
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
