import LoadingSkeleton from '../../components/common/LoadingSkeleton'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  FolderPlus,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  getCategories,
  getProducts,
  getSuppliers,
  importCategoriesCsv,
  importProductsCsv,
  updateCategory,
  updateProduct,
  verifyProduct,
} from '../../services/authApi'

const CATEGORY_TEMPLATE_CSV = `categoryName,description,status
IT Hardware,Laptops desktops and enterprise workstations,ACTIVE
Software & Cloud,Productivity licenses SaaS seats and cloud subscriptions,ACTIVE
Office Furniture,Ergonomic chairs standing desks and conference tables,ACTIVE
Networking & Security,Switches firewalls access points and cabling,ACTIVE`

const PRODUCT_TEMPLATE_CSV = `sku,productName,categoryName,brand,unit,price,minimumStock,reorderLevel,description,status,verified
EPS-LAP-5440,Dell Latitude 5440 14-inch,IT Hardware,Dell,PCS,78000,10,4,i7 16GB RAM 512GB SSD corporate laptop,ACTIVE,true
EPS-MON-U2723,Dell UltraSharp 27 4K USB-C,IT Hardware,Dell,PCS,48900,12,4,27-inch IPS 4K monitor with 90W hub,ACTIVE,true
EPS-CHR-ERG1,Herman Miller Sayl Chair,Office Furniture,Herman Miller,PCS,52000,8,2,Ergonomic mesh office seating,ACTIVE,true`

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

function parseCsvText(rawText) {
  const clean = String(rawText || '').replace(/^\uFEFF/, '')
  if (!clean.trim()) return []
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && clean[i + 1] === '\n') i += 1
      row.push(cell.trim())
      if (row.some((v) => v !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  if (row.some((v) => v !== '')) rows.push(row)
  return rows
}

function downloadCsvFile(filename, csvContent) {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function escapeCsvCell(val) {
  const str = String(val ?? '')
  return /[",\r\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str
}

async function fetchMasterCatalogData() {
  const [cats, prods, sups] = await Promise.all([
    getCategories().catch(() => []),
    getProducts().catch(() => []),
    getSuppliers().catch(() => []),
  ])
  return {
    categories: Array.isArray(cats) ? cats : [],
    products: Array.isArray(prods) ? prods : [],
    suppliers: Array.isArray(sups) ? sups : [],
  }
}

const emptyProductForm = (categoryId = '') => ({
  productId: null,
  productName: '',
  sku: '',
  brand: '',
  price: '',
  categoryId: categoryId ? String(categoryId) : '',
  supplierId: '',
  unit: 'PCS',
  minimumStock: 5,
  maximumStock: 100,
  reorderLevel: 2,
  status: 'ACTIVE',
  verified: true,
  description: '',
})

const emptyCategoryForm = () => ({
  categoryId: null,
  categoryName: '',
  description: '',
  status: 'ACTIVE',
})

function ProductVerificationPage() {
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  const [selectedCategoryId, setSelectedCategoryId] = useState(() => {
    const saved = localStorage.getItem('eps-admin-selected-category') || 'ALL'
    if (saved !== 'ALL') localStorage.removeItem('eps-admin-selected-category')
    return saved
  })
  const [categorySearch, setCategorySearch] = useState('')
  const [categoryStatusFilter, setCategoryStatusFilter] = useState('ALL')

  const [productSearch, setProductSearch] = useState('')
  const [productFilter, setProductFilter] = useState('ALL')

  const [notice, setNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [busy, setBusy] = useState(false)

  // Category modal state
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm)

  // Product Add/Edit modal state
  const [showProductModal, setShowProductModal] = useState(false)
  const [productForm, setProductForm] = useState(() => emptyProductForm(''))

  // CSV Import modal state
  const [csvModalType, setCsvModalType] = useState(null) // 'CATEGORIES' | 'PRODUCTS' | null
  const [csvText, setCsvText] = useState('')
  const [csvDefaultCategoryId, setCsvDefaultCategoryId] = useState('')
  const [csvAutoVerify, setCsvAutoVerify] = useState(true)

  const flashNotice = (msg) => {
    setErrorMsg('')
    setNotice(msg)
  }

  const refreshAll = async () => {
    setIsLoading(true)
    try {
      const data = await fetchMasterCatalogData()
      setCategories(data.categories)
      setProducts(data.products)
      setSuppliers(data.suppliers)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetchMasterCatalogData()
      .then((data) => {
        if (!active) return
        setCategories(data.categories)
        setProducts(data.products)
        setSuppliers(data.suppliers)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [])

  const categoryCountMap = useMemo(() => {
    const counts = new Map()
    products.forEach((p) => {
      const cid = String(p.categoryId || '')
      counts.set(cid, (counts.get(cid) || 0) + 1)
    })
    return counts
  }, [products])

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.categoryId) === String(selectedCategoryId)) || null,
    [categories, selectedCategoryId]
  )

  const visibleCategories = useMemo(() => {
    const term = categorySearch.trim().toLowerCase()
    return categories.filter((c) => {
      const st = String(c.status || 'ACTIVE').toUpperCase()
      const matchesStatus = categoryStatusFilter === 'ALL' || st === categoryStatusFilter
      const matchesSearch =
        !term ||
        String(c.categoryName || '').toLowerCase().includes(term) ||
        String(c.description || '').toLowerCase().includes(term)
      return matchesStatus && matchesSearch
    })
  }, [categories, categorySearch, categoryStatusFilter])

  const productsInSelectedCategory = useMemo(() => {
    if (selectedCategoryId === 'ALL') return products
    return products.filter((p) => String(p.categoryId) === String(selectedCategoryId))
  }, [products, selectedCategoryId])

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase()
    return productsInSelectedCategory.filter((p) => {
      const isVerified = Boolean(p.verified && p.status !== 'PENDING')
      const matchesFilter =
        productFilter === 'ALL'
          ? true
          : productFilter === 'PENDING'
            ? !isVerified
            : isVerified
      const matchesSearch =
        !term ||
        String(p.productName || '').toLowerCase().includes(term) ||
        String(p.sku || '').toLowerCase().includes(term) ||
        String(p.brand || '').toLowerCase().includes(term) ||
        String(p.supplierName || '').toLowerCase().includes(term) ||
        String(p.categoryName || '').toLowerCase().includes(term)
      return matchesFilter && matchesSearch
    })
  }, [productsInSelectedCategory, productFilter, productSearch])

  const pendingCount = productsInSelectedCategory.filter((p) => !p.verified || p.status === 'PENDING').length

  // Category CRUD Handlers
  const openCreateCategory = () => {
    setErrorMsg('')
    setCategoryForm(emptyCategoryForm())
    setShowCategoryModal(true)
  }

  const openEditCategory = (cat) => {
    setErrorMsg('')
    setCategoryForm({
      categoryId: cat.categoryId,
      categoryName: cat.categoryName || '',
      description: cat.description || '',
      status: String(cat.status || 'ACTIVE').toUpperCase(),
    })
    setShowCategoryModal(true)
  }

  const handleSaveCategory = async (e) => {
    e.preventDefault()
    if (!categoryForm.categoryName.trim()) {
      setErrorMsg('Category name is required.')
      return
    }
    setBusy(true)
    setErrorMsg('')
    try {
      const payload = {
        categoryName: categoryForm.categoryName.trim(),
        description: categoryForm.description.trim() || null,
        status: categoryForm.status || 'ACTIVE',
      }
      if (categoryForm.categoryId) {
        const updated = await updateCategory(categoryForm.categoryId, payload)
        setCategories((curr) => curr.map((c) => (c.categoryId === categoryForm.categoryId ? updated : c)))
        setProducts((curr) =>
          curr.map((p) =>
            p.categoryId === categoryForm.categoryId ? { ...p, categoryName: updated.categoryName } : p
          )
        )
        flashNotice(`Category "${updated.categoryName}" updated.`)
      } else {
        const created = await createCategory(payload)
        setCategories((curr) => [...curr, created])
        setSelectedCategoryId(String(created.categoryId))
        flashNotice(`Category "${created.categoryName}" created and selected.`)
      }
      setShowCategoryModal(false)
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Unable to save category.')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleCategoryStatus = async (cat) => {
    const nextStatus = String(cat.status || 'ACTIVE').toUpperCase() === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    setBusy(true)
    try {
      const updated = await updateCategory(cat.categoryId, {
        categoryName: cat.categoryName,
        description: cat.description,
        status: nextStatus,
      })
      setCategories((curr) => curr.map((c) => (c.categoryId === cat.categoryId ? updated : c)))
      flashNotice(`Category "${cat.categoryName}" marked ${nextStatus}.`)
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to update category status.')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.categoryName}"?`)) return
    setBusy(true)
    try {
      await deleteCategory(cat.categoryId)
      setCategories((curr) => curr.filter((c) => c.categoryId !== cat.categoryId))
      if (String(selectedCategoryId) === String(cat.categoryId)) {
        setSelectedCategoryId('ALL')
      }
      flashNotice(`Deleted category "${cat.categoryName}".`)
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Cannot delete category.')
    } finally {
      setBusy(false)
    }
  }

  // Product CRUD & Verification Handlers
  const openCreateProduct = (presetCategoryId = selectedCategoryId) => {
    setErrorMsg('')
    const resolvedCatId =
      presetCategoryId && presetCategoryId !== 'ALL'
        ? presetCategoryId
        : (categories[0]?.categoryId || '')
    setProductForm(emptyProductForm(resolvedCatId))
    setShowProductModal(true)
  }

  const openEditProduct = (prod) => {
    setErrorMsg('')
    setProductForm({
      productId: prod.productId,
      productName: prod.productName || '',
      sku: prod.sku || '',
      brand: prod.brand || '',
      price: prod.price ?? '',
      categoryId: prod.categoryId ? String(prod.categoryId) : (categories[0]?.categoryId ? String(categories[0].categoryId) : ''),
      supplierId: prod.supplierId ? String(prod.supplierId) : '',
      unit: prod.unit || 'PCS',
      minimumStock: prod.minimumStock ?? 0,
      maximumStock: prod.maximumStock ?? '',
      reorderLevel: prod.reorderLevel ?? 0,
      status: prod.status || 'ACTIVE',
      verified: Boolean(prod.verified),
      description: prod.description || '',
    })
    setShowProductModal(true)
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    if (!productForm.categoryId) {
      setErrorMsg('Please select a category for this product.')
      return
    }
    setBusy(true)
    setErrorMsg('')
    const payload = {
      categoryId: Number(productForm.categoryId),
      supplierId: productForm.supplierId ? Number(productForm.supplierId) : null,
      productName: productForm.productName.trim(),
      sku: productForm.sku.trim() || `EPS-SKU-${Date.now().toString().slice(-5)}`,
      brand: productForm.brand.trim() || null,
      unit: productForm.unit || 'PCS',
      price: Number(productForm.price || 0),
      minimumStock: Number(productForm.minimumStock || 0),
      maximumStock: productForm.maximumStock === '' ? null : Number(productForm.maximumStock),
      reorderLevel: Number(productForm.reorderLevel || 0),
      status: productForm.verified ? (productForm.status === 'PENDING' ? 'ACTIVE' : productForm.status) : 'PENDING',
      verified: Boolean(productForm.verified),
      description: productForm.description.trim() || null,
    }

    try {
      if (productForm.productId) {
        const updated = await updateProduct(productForm.productId, payload)
        setProducts((curr) => curr.map((item) => (item.productId === productForm.productId ? updated : item)))
        flashNotice(`Updated product "${updated.productName}" (${updated.sku}).`)
      } else {
        const created = await createProduct(payload)
        setProducts((curr) => [created, ...curr])
        flashNotice(`Added "${created.productName}" to ${created.categoryName || 'selected category'}.`)
      }
      setShowProductModal(false)
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Unable to save product.')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleVerification = async (productId, currentVerified) => {
    const nextVerified = !currentVerified
    setBusy(true)
    try {
      const updated = await verifyProduct(productId, nextVerified)
      setProducts((current) =>
        current.map((item) =>
          item.productId === productId
            ? (updated || { ...item, verified: nextVerified, status: nextVerified ? 'ACTIVE' : 'PENDING' })
            : item
        )
      )
      flashNotice(
        nextVerified
          ? `Product #${productId} verified and published to Employee Catalog.`
          : `Product #${productId} marked pending verification.`
      )
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to update verification status.')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete product "${prod.productName}" (${prod.sku})?`)) return
    setBusy(true)
    try {
      await deleteProduct(prod.productId)
      setProducts((curr) => curr.filter((p) => p.productId !== prod.productId))
      flashNotice(`Deleted product "${prod.productName}".`)
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          'Product is linked to existing requisitions/orders and cannot be deleted; edit status to INACTIVE instead.'
      )
    } finally {
      setBusy(false)
    }
  }

  // CSV Import & Export
  const openCsvModal = (type) => {
    setErrorMsg('')
    setCsvModalType(type)
    setCsvText('')
    if (type === 'PRODUCTS') {
      const defCat = selectedCategoryId !== 'ALL' ? selectedCategoryId : String(categories[0]?.categoryId || '')
      setCsvDefaultCategoryId(defCat)
      setCsvAutoVerify(true)
    }
  }

  const handleCsvFileUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const text = await file.text()
    setCsvText(text)
    event.target.value = ''
  }

  const parsedCsvRows = useMemo(() => parseCsvText(csvText), [csvText])
  const csvHeaders = parsedCsvRows[0] || []
  const csvDataRows = parsedCsvRows.slice(1)

  const handleImportCsvSubmit = async (e) => {
    e.preventDefault()
    if (csvDataRows.length === 0) {
      setErrorMsg('Upload a CSV file or paste CSV rows with a header row first.')
      return
    }
    setBusy(true)
    setErrorMsg('')
    try {
      if (csvModalType === 'CATEGORIES') {
        const res = await importCategoriesCsv(csvText)
        if (Array.isArray(res?.categories)) setCategories(res.categories)
        else await refreshAll()
        flashNotice(
          `Categories CSV imported: ${res.created ?? 0} created, ${res.updated ?? 0} updated, ${res.skipped ?? 0} skipped.`
        )
        if (Array.isArray(res?.errors) && res.errors.length > 0) {
          setErrorMsg(res.errors.slice(0, 3).join(' · '))
        }
      } else if (csvModalType === 'PRODUCTS') {
        const res = await importProductsCsv(
          csvText,
          csvDefaultCategoryId ? Number(csvDefaultCategoryId) : null,
          csvAutoVerify
        )
        if (Array.isArray(res?.categories)) setCategories(res.categories)
        if (Array.isArray(res?.products)) setProducts(res.products)
        else await refreshAll()
        flashNotice(
          `Products CSV imported: ${res.created ?? 0} created, ${res.updated ?? 0} updated, ${res.skipped ?? 0} skipped.`
        )
        if (Array.isArray(res?.errors) && res.errors.length > 0) {
          setErrorMsg(res.errors.slice(0, 3).join(' · '))
        }
      }
      setCsvModalType(null)
      setCsvText('')
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'CSV import failed.')
    } finally {
      setBusy(false)
    }
  }

  const exportCategoriesCsv = () => {
    const header = 'categoryId,categoryName,description,status'
    const lines = categories.map((c) =>
      [c.categoryId, c.categoryName, c.description || '', c.status || 'ACTIVE'].map(escapeCsvCell).join(',')
    )
    downloadCsvFile(`categories-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...lines].join('\n'))
  }

  const exportProductsCsv = () => {
    const header = 'sku,productName,categoryName,brand,unit,price,minimumStock,reorderLevel,description,status,verified'
    const lines = filteredProducts.map((p) =>
      [
        p.sku || '',
        p.productName || '',
        p.categoryName || '',
        p.brand || '',
        p.unit || 'PCS',
        p.price ?? 0,
        p.minimumStock ?? 0,
        p.reorderLevel ?? 0,
        p.description || '',
        p.status || 'ACTIVE',
        Boolean(p.verified),
      ].map(escapeCsvCell).join(',')
    )
    const slug = selectedCategory ? selectedCategory.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'all'
    downloadCsvFile(`products-${slug}-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...lines].join('\n'))
  }

  if (isLoading && !categories.length && !products.length) return <LoadingSkeleton variant="list" label="Loading catalog" />

  return (
    <div className="product-verification-page">
      <div className="page-heading">
        <div>
          <div className="admin-badge-pill">
            <ShieldCheck size={14} />
            <span>Master Catalog Administration</span>
          </div>
          <h1 style={{ marginTop: '8px' }}>Categories, Products &amp; CSV Import</h1>
          <p>
            Create, edit, or import categories via CSV; click any category to add, update, verify, or bulk-import products inside it.
          </p>
        </div>
        <div className="heading-actions">
          <button className="quiet-button" type="button" onClick={refreshAll} disabled={isLoading || busy}>
            <RefreshCw size={15} className={isLoading ? 'spin-icon' : ''} /> Refresh
          </button>
          <button className="quiet-button" type="button" onClick={() => openCsvModal('CATEGORIES')}>
            <Upload size={15} /> Import Categories CSV
          </button>
          <button className="secondary-button" type="button" onClick={openCreateCategory}>
            <FolderPlus size={15} /> Add Category
          </button>
          <button className="quiet-button" type="button" onClick={() => openCsvModal('PRODUCTS')}>
            <Upload size={15} /> Import Products CSV
          </button>
          <button className="primary-button" type="button" onClick={() => openCreateProduct(selectedCategoryId)}>
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {notice && (
        <div className="success-banner">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X size={15} /></button>
        </div>
      )}

      {errorMsg && (
        <div className="error-banner" style={{ marginBottom: '16px' }}>
          <AlertTriangle size={18} />
          <span>{errorMsg}</span>
          <button type="button" className="quiet-button sm-button" style={{ marginLeft: 'auto' }} onClick={() => setErrorMsg('')}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* SECTION 1: CATEGORIES MANAGER */}
      <section className="content-panel" style={{ marginBottom: '24px' }}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Step 1 · Master Categories</p>
            <h2>Procurement Categories ({categories.length})</h2>
          </div>
          <div className="heading-actions">
            <button className="quiet-button sm-button" type="button" onClick={exportCategoriesCsv} disabled={categories.length === 0}>
              <Download size={14} /> Export CSV
            </button>
            <button className="quiet-button sm-button" type="button" onClick={() => openCsvModal('CATEGORIES')}>
              <Upload size={14} /> Import CSV
            </button>
            <button className="primary-button sm-button" type="button" onClick={openCreateCategory}>
              <FolderPlus size={14} /> New Category
            </button>
          </div>
        </div>

        <div className="filter-row" style={{ alignItems: 'center', marginBottom: '14px' }}>
          <div className="inner-search">
            <Search size={16} />
            <input
              placeholder="Search categories by name or description..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
            />
          </div>
          <div className="tab-pill-group">
            <button
              type="button"
              className={`tab-pill ${selectedCategoryId === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedCategoryId('ALL')}
            >
              Show All Products ({products.length})
            </button>
            {['ALL', 'ACTIVE', 'INACTIVE'].map((st) => (
              <button
                key={st}
                type="button"
                className={`tab-pill ${categoryStatusFilter === st ? 'active' : ''}`}
                onClick={() => setCategoryStatusFilter(st)}
              >
                {st === 'ALL' ? 'All Statuses' : st}
              </button>
            ))}
          </div>
        </div>

        {isLoading && categories.length === 0 ? (
          <LoadingSkeleton variant="rows" label="Loading categories" />
        ) : visibleCategories.length === 0 ? (
          <div className="catalog-loading">No categories match your filter. Click New Category or Import CSV to add categories.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleCategories.map((cat) => {
                  const isSelected = String(selectedCategoryId) === String(cat.categoryId)
                  const count = categoryCountMap.get(String(cat.categoryId)) || 0
                  const active = String(cat.status || 'ACTIVE').toUpperCase() === 'ACTIVE'
                  return (
                    <tr
                      key={cat.categoryId}
                      style={isSelected ? { background: 'var(--peach-soft)' } : undefined}
                    >
                      <td className="mono">#{cat.categoryId}</td>
                      <td>
                        <button
                          type="button"
                          className="text-button"
                          style={{ padding: 0, fontWeight: 600 }}
                          onClick={() => setSelectedCategoryId(String(cat.categoryId))}
                        >
                          <Layers size={14} /> {cat.categoryName}
                        </button>
                      </td>
                      <td><small>{cat.description || '—'}</small></td>
                      <td><strong>{count}</strong> items</td>
                      <td>
                        <span className={`badge ${active ? 'st-approved' : 'st-rejected'}`}>
                          {active ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className={`sm-button ${isSelected ? 'primary-button' : 'quiet-button'}`}
                            onClick={() => setSelectedCategoryId(String(cat.categoryId))}
                          >
                            <Package size={13} /> {isSelected ? 'Selected' : 'View Products'}
                          </button>
                          <button
                            type="button"
                            className="quiet-button sm-button"
                            onClick={() => openEditCategory(cat)}
                            title="Edit Category"
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            className="quiet-button sm-button"
                            disabled={busy}
                            onClick={() => handleToggleCategoryStatus(cat)}
                          >
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="quiet-button sm-button"
                            disabled={busy}
                            onClick={() => handleDeleteCategory(cat)}
                            title="Delete Category"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 2: PRODUCTS IN SELECTED CATEGORY */}
      <section className="content-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">
              Step 2 · {selectedCategory ? `Category #${selectedCategory.categoryId}` : 'All Categories'}
            </p>
            <h2>
              {selectedCategory
                ? `${selectedCategory.categoryName} — Products (${filteredProducts.length})`
                : `All Catalog Products (${filteredProducts.length})`}
            </h2>
          </div>
          <div className="heading-actions">
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '190px' }}
              aria-label="Filter products by category"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
            >
              <option value="ALL">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={String(c.categoryId)}>
                  {c.categoryName} ({categoryCountMap.get(String(c.categoryId)) || 0})
                </option>
              ))}
            </select>
            <button className="quiet-button sm-button" type="button" onClick={exportProductsCsv} disabled={filteredProducts.length === 0}>
              <Download size={14} /> Export CSV
            </button>
            <button className="quiet-button sm-button" type="button" onClick={() => openCsvModal('PRODUCTS')}>
              <Upload size={14} /> Import Products CSV
            </button>
            <button className="primary-button sm-button" type="button" onClick={() => openCreateProduct(selectedCategoryId)}>
              <Plus size={14} /> {selectedCategory ? `Add to ${selectedCategory.categoryName}` : 'Add Product'}
            </button>
          </div>
        </div>

        <div className="filter-row" style={{ alignItems: 'center', marginBottom: '14px' }}>
          <div className="inner-search">
            <Search size={16} />
            <input
              placeholder="Search products by name, SKU, brand, or supplier..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
            />
          </div>

          <div className="tab-pill-group">
            <button
              className={`tab-pill ${productFilter === 'ALL' ? 'active' : ''}`}
              type="button"
              onClick={() => setProductFilter('ALL')}
            >
              All ({productsInSelectedCategory.length})
            </button>
            <button
              className={`tab-pill ${productFilter === 'PENDING' ? 'active' : ''}`}
              type="button"
              onClick={() => setProductFilter('PENDING')}
            >
              Pending Verification ({pendingCount})
            </button>
            <button
              className={`tab-pill ${productFilter === 'VERIFIED' ? 'active' : ''}`}
              type="button"
              onClick={() => setProductFilter('VERIFIED')}
            >
              Verified ({productsInSelectedCategory.length - pendingCount})
            </button>
          </div>
        </div>

        <div className="verification-table">
          <div className="v-table-head" style={{ gridTemplateColumns: '1.35fr 1fr 0.8fr 0.85fr 0.9fr 1.35fr' }}>
            <span>Product Details</span>
            <span>SKU, Brand &amp; Category</span>
            <span>Price</span>
            <span>Stock / Reorder</span>
            <span>Status</span>
            <span style={{ textAlign: 'right' }}>Actions</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="catalog-loading" style={{ margin: '20px 0' }}>
              No products in {selectedCategory ? selectedCategory.categoryName : 'this view'}. Click Add Product or Import Products CSV above.
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isVerified = Boolean(p.verified && p.status !== 'PENDING')
              return (
                <div
                  className="v-table-row"
                  key={p.productId || p.sku}
                  style={{ gridTemplateColumns: '1.35fr 1fr 0.8fr 0.85fr 0.9fr 1.35fr' }}
                >
                  <div>
                    <strong>{p.productName}</strong>
                    <small>
                      #{p.productId} · {p.supplierName || 'General Vendor'}
                      {p.description ? ` · ${p.description.slice(0, 48)}${p.description.length > 48 ? '…' : ''}` : ''}
                    </small>
                  </div>
                  <div>
                    <span className="sku-badge">{p.sku || 'N/A'}</span>
                    <small style={{ color: '#71645C', marginTop: '3px', display: 'block' }}>
                      {p.brand || 'Generic'} · {p.categoryName || `Cat #${p.categoryId || 1}`}
                    </small>
                  </div>
                  <div>
                    <strong>{money(p.price)}</strong>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>per {p.unit || 'PCS'}</small>
                  </div>
                  <div>
                    <span style={{ fontSize: '12.5px' }}>Min: {p.minimumStock ?? 0}</span>
                    <small style={{ color: '#71645C', display: 'block' }}>
                      Reorder @ {p.reorderLevel ?? 0}
                    </small>
                  </div>
                  <div>
                    {isVerified ? (
                      <span className="status-badge status-approved">
                        <span /> {p.status === 'INACTIVE' ? 'Inactive' : 'Verified'}
                      </span>
                    ) : (
                      <span className="status-badge status-pending_approval">
                        <span /> Pending
                      </span>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      className="quiet-button sm-button"
                      type="button"
                      onClick={() => openEditProduct(p)}
                      title="Edit / Update Product"
                    >
                      <Edit3 size={13} /> Edit
                    </button>
                    {isVerified ? (
                      <button
                        className="quiet-button sm-button"
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleVerification(p.productId, true)}
                      >
                        Unverify
                      </button>
                    ) : (
                      <button
                        className="primary-button sm-button"
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleVerification(p.productId, false)}
                      >
                        <Check size={13} /> Verify
                      </button>
                    )}
                    <button
                      className="quiet-button sm-button"
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteProduct(p)}
                      title="Delete Product"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* ADD / EDIT CATEGORY MODAL */}
      {showCategoryModal && (
        <div className="modal-backdrop">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2>{categoryForm.categoryId ? 'Modify Category' : 'Add New Category'}</h2>
              <button type="button" onClick={() => setShowCategoryModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveCategory} className="modal-form">
              <label>
                Category Name
                <input
                  required
                  placeholder="e.g. Cloud Infrastructure"
                  value={categoryForm.categoryName}
                  onChange={(e) => setCategoryForm({ ...categoryForm, categoryName: e.target.value })}
                />
              </label>

              <label>
                Description
                <textarea
                  rows="3"
                  placeholder="Items covered under this category..."
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                />
              </label>

              <label>
                Status
                <select
                  value={categoryForm.status}
                  onChange={(e) => setCategoryForm({ ...categoryForm, status: e.target.value })}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </label>

              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={() => setShowCategoryModal(false)}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={busy}>
                  {categoryForm.categoryId ? 'Save Category Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / UPDATE PRODUCT MODAL */}
      {showProductModal && (
        <div className="modal-backdrop">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2>{productForm.productId ? 'Update Catalog Product' : 'Add Product to Category'}</h2>
              <button type="button" onClick={() => setShowProductModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveProduct} className="modal-form">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label>
                  Category
                  <select
                    required
                    value={productForm.categoryId}
                    onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.categoryId} value={String(c.categoryId)}>
                        {c.categoryName}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Supplier (Optional)
                  <select
                    value={productForm.supplierId}
                    onChange={(e) => setProductForm({ ...productForm, supplierId: e.target.value })}
                  >
                    <option value="">Any / Master Catalog</option>
                    {suppliers.map((s) => (
                      <option key={s.supplierId} value={String(s.supplierId)}>
                        {s.supplierName}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Product Name
                <input
                  required
                  placeholder="e.g. Dell Latitude 5440"
                  value={productForm.productName}
                  onChange={(e) => setProductForm({ ...productForm, productName: e.target.value })}
                />
              </label>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label>
                  Brand
                  <input
                    placeholder="e.g. Dell"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                  />
                </label>
                <label>
                  SKU (Stock Keeping Unit)
                  <input
                    placeholder="e.g. EPS-LT-5440"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <label>
                  Price (INR)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="e.g. 78000"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  />
                </label>
                <label>
                  Unit
                  <select
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                  >
                    <option value="PCS">PCS (Pieces)</option>
                    <option value="SEATS">SEATS (Licenses)</option>
                    <option value="BOX">BOX (Pack)</option>
                    <option value="SET">SET</option>
                    <option value="PACK">PACK</option>
                  </select>
                </label>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <label>
                  Min Stock
                  <input
                    type="number"
                    min="0"
                    value={productForm.minimumStock}
                    onChange={(e) => setProductForm({ ...productForm, minimumStock: e.target.value })}
                  />
                </label>
                <label>
                  Max Stock
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={productForm.maximumStock}
                    onChange={(e) => setProductForm({ ...productForm, maximumStock: e.target.value })}
                  />
                </label>
                <label>
                  Reorder Level
                  <input
                    type="number"
                    min="0"
                    value={productForm.reorderLevel}
                    onChange={(e) => setProductForm({ ...productForm, reorderLevel: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'center' }}>
                <label>
                  Status
                  <select
                    value={productForm.status}
                    onChange={(e) => setProductForm({ ...productForm, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="PENDING">PENDING</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', flexDirection: 'row', marginTop: '18px' }}>
                  <input
                    type="checkbox"
                    style={{ width: 'auto' }}
                    checked={productForm.verified}
                    onChange={(e) => setProductForm({ ...productForm, verified: e.target.checked })}
                  />
                  <span>Verified (Publish to Catalog)</span>
                </label>
              </div>

              <label>
                Description
                <textarea
                  rows="2"
                  placeholder="Specs and procurement details..."
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={() => setShowProductModal(false)}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={busy}>
                  {productForm.productId ? 'Update Product' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV IMPORT MODAL (CATEGORIES OR PRODUCTS) */}
      {csvModalType && (
        <div className="modal-backdrop">
          <div className="modal-dialog" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h2>
                {csvModalType === 'CATEGORIES' ? 'Import Categories from CSV' : 'Import Products from CSV'}
              </h2>
              <button type="button" onClick={() => setCsvModalType(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleImportCsvSubmit} className="modal-form">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <small style={{ color: 'var(--muted)' }}>
                  {csvModalType === 'CATEGORIES'
                    ? 'Columns: categoryName, description, status (existing categories matched by name are updated).'
                    : 'Columns: sku, productName, categoryName, brand, unit, price, minimumStock, reorderLevel, description, status, verified (matches/updates by SKU).'}
                </small>
                <button
                  type="button"
                  className="quiet-button sm-button"
                  onClick={() =>
                    downloadCsvFile(
                      csvModalType === 'CATEGORIES' ? 'categories-template.csv' : 'products-template.csv',
                      csvModalType === 'CATEGORIES' ? CATEGORY_TEMPLATE_CSV : PRODUCT_TEMPLATE_CSV
                    )
                  }
                >
                  <Download size={13} /> Download Sample CSV
                </button>
              </div>

              {csvModalType === 'PRODUCTS' && (
                <div className="form-grid" style={{ gridTemplateColumns: '1.3fr 1fr', gap: '12px', alignItems: 'center' }}>
                  <label>
                    Default Category (if omitted in CSV)
                    <select
                      value={csvDefaultCategoryId}
                      onChange={(e) => setCsvDefaultCategoryId(e.target.value)}
                    >
                      <option value="">Use CSV categoryName / categoryId</option>
                      {categories.map((c) => (
                        <option key={c.categoryId} value={String(c.categoryId)}>
                          {c.categoryName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', flexDirection: 'row', marginTop: '18px' }}>
                    <input
                      type="checkbox"
                      style={{ width: 'auto' }}
                      checked={csvAutoVerify}
                      onChange={(e) => setCsvAutoVerify(e.target.checked)}
                    />
                    <span>Auto-verify imported items</span>
                  </label>
                </div>
              )}

              <label>
                Upload .csv File
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} />
              </label>

              <label>
                Or Paste CSV Content
                <textarea
                  rows="6"
                  style={{ fontFamily: 'monospace', fontSize: '12px' }}
                  placeholder={csvModalType === 'CATEGORIES' ? CATEGORY_TEMPLATE_CSV : PRODUCT_TEMPLATE_CSV}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                />
              </label>

              {csvDataRows.length > 0 && (
                <div style={{ border: '1px solid var(--line)', borderRadius: '8px', padding: '10px', maxHeight: '180px', overflow: 'auto' }}>
                  <small style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                    Preview: {csvDataRows.length} data row(s) detected
                  </small>
                  <table className="table" style={{ fontSize: '12px', marginBottom: 0 }}>
                    <thead>
                      <tr>
                        {csvHeaders.map((h, i) => <th key={`${h}-${i}`}>{h}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {csvDataRows.slice(0, 5).map((r, rIdx) => (
                        <tr key={rIdx}>
                          {csvHeaders.map((_, cIdx) => <td key={cIdx}>{r[cIdx] || '—'}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={() => setCsvModalType(null)}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={busy || csvDataRows.length === 0}>
                  <Upload size={14} /> {busy ? 'Importing...' : `Import ${csvDataRows.length || 0} Row(s)`}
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
