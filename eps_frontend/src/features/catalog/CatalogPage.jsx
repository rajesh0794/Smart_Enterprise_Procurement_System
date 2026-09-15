import { useEffect, useMemo, useState } from 'react'
import { Bell, ChevronDown, Heart, LayoutGrid, LogOut, Search, ShoppingBag, SlidersHorizontal, Sparkles } from 'lucide-react'
import { getCatalog } from '../../services/authApi'
import elogo from '../../assets/elogo.png'
import './CatalogPage.css'

const sampleCategories = [
  { categoryId: 'all', categoryName: 'All products' },
  { categoryId: 'software', categoryName: 'Software' },
  { categoryId: 'laptops', categoryName: 'Laptops' },
  { categoryId: 'computers', categoryName: 'Computers' },
  { categoryId: 'accessories', categoryName: 'Computer accessories' },
]

const sampleProducts = [
  { productId: 'p1', productName: 'Business Productivity Suite', brand: 'Microsoft 365', price: 12.5, unit: 'per user / month', description: 'Business email, documents, meetings and cloud storage.', categoryId: 'software', image: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=700&q=85' },
  { productId: 'p2', productName: '14-inch Business Laptop', brand: 'Lenovo ThinkPad', price: 899, unit: 'per unit', description: 'Reliable performance for everyday business work.', categoryId: 'laptops', image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=700&q=85' },
  { productId: 'p3', productName: 'MacBook Air 15-inch', brand: 'Apple', price: 1299, unit: 'per unit', description: 'Lightweight laptop with long battery life for teams.', categoryId: 'laptops', image: 'https://images.unsplash.com/photo-1517336714739-489689fd1ca8?auto=format&fit=crop&w=700&q=85' },
  { productId: 'p4', productName: 'Small Form Desktop Computer', brand: 'Dell OptiPlex', price: 749, unit: 'per unit', description: 'Compact desktop power for shared workstations.', categoryId: 'computers', image: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=700&q=85' },
  { productId: 'p5', productName: '27-inch 4K USB-C Monitor', brand: 'Dell UltraSharp', price: 489, unit: 'per unit', description: 'Sharp, spacious display for productive desk setups.', categoryId: 'accessories', image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=700&q=85' },
  { productId: 'p6', productName: 'USB-C Docking Station', brand: 'Anker', price: 159, unit: 'per unit', description: 'Connect laptops to monitors, power and peripherals.', categoryId: 'accessories', image: 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=700&q=85' },
]

const technologyTerms = ['software', 'laptop', 'computer', 'desktop', 'monitor', 'keyboard', 'mouse', 'dock', 'tech', 'server']

const displayCategoryName = (categoryName) => {
  const normalizedName = String(categoryName || '').trim().toLowerCase()
  return normalizedName === 'laptop' || normalizedName === 'laptops' ? 'Laptops' : categoryName
}

const formatPrice = (price) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(Number(price || 0))

function CatalogPage({ session, onLogout }) {
  const [categories, setCategories] = useState(sampleCategories)
  const [products, setProducts] = useState(sampleProducts)
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [cartCount, setCartCount] = useState(0)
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
          return product.status !== 'INACTIVE' && liveCategoryIds.has(String(product.categoryId))
        }) || []
        if (liveCategories.length || liveProducts.length) {
          setCategories([{ categoryId: 'all', categoryName: 'All products' }, ...liveCategories])
          setProducts(liveProducts)
        } else setUsingSampleData(true)
      })
      .catch(() => setUsingSampleData(true))
      .finally(() => setIsLoading(false))
    return () => { isCurrent = false }
  }, [])

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = activeCategory === 'all' || String(product.categoryId) === String(activeCategory)
    const searchable = `${product.productName} ${product.brand} ${product.description}`.toLowerCase()
    return matchesCategory && searchable.includes(search.toLowerCase())
  }), [activeCategory, products, search])

  const categoryName = (categoryId) => categories.find((category) => String(category.categoryId) === String(categoryId))?.categoryName || 'Featured'

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <div className="catalog-brand"><img src={elogo} alt="EPS Logo" className="brand-logo-img" /><span>EPS <small>procurement</small></span><span className="workspace-pill">Workspace</span></div>
        <div className="catalog-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, brands or SKUs" aria-label="Search products" /><kbd>/</kbd></div>
        <nav className="catalog-actions" aria-label="Account actions">
          <button type="button" title="Notifications"><Bell size={19} /><span className="notification-dot" /></button>
          <button type="button" className="cart-button" title="Shopping cart"><ShoppingBag size={19} /><span>{cartCount}</span></button>
          <button type="button" className="account-button" title="Account"><span className="account-avatar">{(session.fullName || 'A').slice(0, 1).toUpperCase()}</span><span>{session.fullName || 'Account'}</span><ChevronDown size={14} /></button>
          <button type="button" className="logout-icon" onClick={onLogout} title="Sign out"><LogOut size={17} /></button>
        </nav>
      </header>

      <section className="catalog-hero">
        <div><p className="eyebrow">Curated for your team</p><h1>Everything your workday needs.</h1><p>Browse approved products and make your next purchase request in minutes.</p></div>
        <div className="hero-stat"><Sparkles size={18} /><span><strong>One catalogue.</strong><br />Better decisions.</span></div>
      </section>

      <div className="category-strip">
        <div className="category-label"><LayoutGrid size={17} /><span>Categories</span></div>
        <div className="category-list">{categories.map((category) => <button key={category.categoryId} className={String(activeCategory) === String(category.categoryId) ? 'active' : ''} type="button" onClick={() => setActiveCategory(category.categoryId)}>{category.categoryName}</button>)}</div>
      </div>

      <section className="catalog-content">
        <div className="catalog-toolbar"><div><p className="eyebrow">{activeCategory === 'all' ? 'All catalogue' : categoryName(activeCategory)}</p><h2>{search ? `Results for “${search}”` : 'Popular with procurement teams'}</h2></div><button className="filter-button" type="button"><SlidersHorizontal size={16} /> Filters</button></div>
        {usingSampleData && <p className="data-note">Showing sample catalogue items. Connect the EPS backend to load your live inventory.</p>}
        {isLoading ? <div className="catalog-loading">Loading your catalogue...</div> : <div className="product-grid">{visibleProducts.map((product) => <article className="product-card" key={product.productId}><div className="product-image"><img src={product.image || sampleProducts[0].image} alt="" /><button type="button" className="heart-button" title="Save item"><Heart size={17} /></button><span className="category-tag">{categoryName(product.categoryId)}</span></div><div className="product-info"><p className="product-brand">{product.brand || 'EPS approved'} · {product.supplierName || 'Supplier pending'}</p><h3>{product.productName}</h3><p className="product-description">{product.description || 'Approved product for your procurement needs.'}</p><div className="product-buy"><div><strong>{formatPrice(product.price)}</strong><small>{product.unit || 'per unit'}</small></div><button type="button" onClick={() => setCartCount((count) => count + 1)}>Add to cart</button></div></div></article>)}</div>}
        {!isLoading && !visibleProducts.length && <div className="empty-state">No products match your search.</div>}
      </section>
    </main>
  )
}

export default CatalogPage