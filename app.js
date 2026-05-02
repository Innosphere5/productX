const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.origin.includes('file://');
const BASE_URL = isLocal ? 'http://localhost:5000' : 'https://productx-backend-s73k.onrender.com';
const API_URL = `${BASE_URL}/api`;




// --- Utility Functions ---

function showToast(title, message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle');
  
  toast.innerHTML = `
    <div class="toast-icon"><i class="fas ${icon}"></i></div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
  `;

  container.appendChild(toast);
  
  // Auto remove after animation
  setTimeout(() => {
    toast.remove();
  }, 5000);
}

// Fallback for showAlert
function showAlert(message, type = 'error') {
  showToast(type === 'error' ? 'Error' : 'Success', message, type);
}

function handleImageError(img) {
  img.onerror = null;
  img.src = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800';
  img.classList.add('image-fallback');
}


function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}

async function apiCall(endpoint, method = 'GET', body = null) {
  const isFormData = body instanceof FormData;
  
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const options = {
    method,
    headers
  };
  
  if (body) {
    options.body = isFormData ? body : JSON.stringify(body);
  }
  
  try {
    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }
    
    return data;
  } catch (err) {
    console.error('API Error:', err);
    throw err;
  }
}

// --- Authentication ---

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
      const data = await apiCall('/auth/login', 'POST', { email, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify({ name: data.name, email: data.email, role: data.role }));
      
      window.location.href = data.role === 'Admin' ? 'admin.html' : 'dashboard.html';
    } catch (error) {
      showAlert(error.message);
    }
  });
}

const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role') ? document.getElementById('role').value : 'User';

    try {
      const data = await apiCall('/auth/register', 'POST', { name, email, password, role });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify({ name: data.name, email: data.email, role: data.role }));
      
      window.location.href = data.role === 'Admin' ? 'admin.html' : 'dashboard.html';
    } catch (error) {
      showAlert(error.message);
    }
  });
}

// --- Global Handlers ---

// Global Logout Handler (Event Delegation)
document.addEventListener('click', (e) => {
  const logoutBtn = e.target.closest('#logoutBtn') || e.target.closest('.logout-trigger');
  if (logoutBtn) {
    e.preventDefault();
    logout();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const currentPath = window.location.pathname;
  const user = getUser();
  const token = getToken();

  // Redirect to login if not authenticated
  if (!token && !currentPath.includes('login.html') && !currentPath.includes('signup.html')) {
    window.location.href = 'login.html';
    return;
  }

  // Redirect if already authenticated
  if (token && (currentPath.includes('login.html') || currentPath.includes('signup.html') || currentPath.endsWith('/') || currentPath.endsWith('index.html'))) {
    window.location.href = user && user.role === 'Admin' ? 'admin.html' : 'dashboard.html';
    return;
  }

  // Admin Route Protection
  if (currentPath.includes('admin.html') && (!user || user.role !== 'Admin')) {
    window.location.href = 'dashboard.html';
    return;
  }

  // Common UI Setup
  const userNameDisplay = document.getElementById('userNameDisplay');
  if (userNameDisplay && user) {
    userNameDisplay.innerHTML = `<i class="fas fa-user-circle"></i> ${user.name}`;
    userNameDisplay.classList.remove('d-none');
    // Ensure it's visible on mobile if d-md-block was used
    userNameDisplay.classList.add('d-block');
  }

  const adminLink = document.getElementById('adminLink');
  if (adminLink && user && user.role === 'Admin') {
    adminLink.classList.remove('d-none');
  }

  // Page Specific Setup
  if (currentPath.includes('dashboard.html')) {
    loadProducts();

    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const sortBy = document.getElementById('sortBy');
    const minPrice = document.getElementById('minPrice');
    const maxPrice = document.getElementById('maxPrice');

    if (searchBtn && searchInput) {
      searchBtn.addEventListener('click', () => loadProducts());
      searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loadProducts();
      });
    }

    [categoryFilter, sortBy].forEach(el => {
      if (el) el.addEventListener('change', () => loadProducts());
    });

    [minPrice, maxPrice].forEach(el => {
      if (el) el.addEventListener('input', () => loadProducts());
    });
  }

  if (currentPath.includes('admin.html')) {
    loadAdminProducts();
    loadAdminUsers();
    loadAdminOrders();
    loadAdminStats();
    setupAdminModals();
    setupPdfGeneration();
  }

  setupMobileMenu();
});

// --- Mobile Menu ---
function setupMobileMenu() {
  const navbar = document.querySelector('.navbar .container');
  if (!navbar) return;

  // Create Mobile Menu Toggle
  const toggle = document.createElement('button');
  toggle.className = 'mobile-menu-toggle';
  toggle.innerHTML = '<i class="fas fa-bars"></i>';
  navbar.appendChild(toggle);

  // Create Overlay
  const overlay = document.createElement('div');
  overlay.className = 'menu-overlay';
  document.body.appendChild(overlay);

  // Create Mobile Menu
  const mobileMenu = document.createElement('div');
  mobileMenu.className = 'mobile-menu';
  
  // Clone nav links
  const navLinks = document.querySelector('.nav-links');
  if (navLinks) {
    const clonedLinks = navLinks.cloneNode(true);
    clonedLinks.style.display = 'flex';
    clonedLinks.style.flexDirection = 'column';
    
    // Remove IDs from cloned elements to prevent conflicts
    clonedLinks.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    
    // The global listener above will handle clicks on cloned buttons 
    // as long as they had the id="logoutBtn" originally (but we removed it).
    // Wait, if I remove the ID, the delegated listener won't find it by ID.
    // Let's add a class instead.
    const originalLogout = navLinks.querySelector('#logoutBtn');
    if (originalLogout) {
      const clonedLogout = Array.from(clonedLinks.querySelectorAll('a, button')).find(el => el.textContent.includes('Logout'));
      if (clonedLogout) clonedLogout.classList.add('logout-trigger');
    }

    mobileMenu.appendChild(clonedLinks);
  }

  document.body.appendChild(mobileMenu);

  function toggleMenu() {
    toggle.classList.toggle('active');
    mobileMenu.classList.toggle('active');
    overlay.classList.toggle('active');
    toggle.innerHTML = mobileMenu.classList.contains('active') ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
    document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
  }

  toggle.addEventListener('click', toggleMenu);
  overlay.addEventListener('click', toggleMenu);

  // Close menu on link click
  mobileMenu.querySelectorAll('.nav-link, .btn').forEach(link => {
    link.addEventListener('click', () => {
      if (mobileMenu.classList.contains('active')) toggleMenu();
    });
  });
}

// --- Dashboard Logic ---

async function loadProducts() {
  const productsGrid = document.getElementById('productsGrid');
  if (!productsGrid) return;

  const keyword = document.getElementById('searchInput')?.value || '';
  const category = document.getElementById('categoryFilter')?.value || 'All';
  const sortBy = document.getElementById('sortBy')?.value || 'newest';
  const minPrice = document.getElementById('minPrice')?.value || '';
  const maxPrice = document.getElementById('maxPrice')?.value || '';

  try {
    let queryParams = new URLSearchParams({
      keyword, category, sortBy, minPrice, maxPrice
    });
    
    const products = await apiCall(`/products?${queryParams.toString()}`);
    
    if (products.length === 0) {
      productsGrid.innerHTML = `
        <div class="text-center" style="grid-column: 1/-1; padding: 4rem;">
          <i class="fas fa-box-open fa-3x" style="color: var(--text-light); margin-bottom: 1rem;"></i>
          <p style="color: var(--text-muted);">No products match your criteria.</p>
        </div>`;
      return;
    }

    productsGrid.innerHTML = products.map(product => {
      let imageUrl = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800';
      if (product.image) {
        if (product.image.startsWith('data:') || product.image.startsWith('http')) {
          imageUrl = product.image;
        } else {
          imageUrl = `${BASE_URL}${product.image}`;
        }
      }
      const stockStatus = product.stock <= 0 ? '<span class="stock-badge stock-out">Out of Stock</span>' : 
                         product.stock < 10 ? `<span class="stock-badge stock-low">Low Stock: ${product.stock}</span>` : 
                         `<span class="text-muted" style="font-size: 0.75rem;">In Stock: ${product.stock}</span>`;
      
      return `
        <div class="product-card">
          <div class="product-image-wrapper">
            <img src="${imageUrl}" alt="${product.title}" class="product-image" onerror="handleImageError(this)">
            <div style="position: absolute; top: 1rem; right: 1rem;">${stockStatus}</div>
          </div>
          <div class="product-content">
            <div class="flex justify-between items-center mb-2">
              <span class="badge badge-user">${product.category}</span>
              <span style="font-weight: 800; color: var(--primary);">$${product.price.toFixed(2)}</span>
            </div>
            <h3 class="product-title">${product.title}</h3>
            <p class="product-desc">${product.description}</p>
            <div class="product-footer">
              <button class="btn btn-primary btn-small btn-block" ${product.stock <= 0 ? 'disabled' : ''} onclick="buyProduct('${product._id}', '${product.title.replace(/'/g, "\\'")}', ${product.price})">
                <i class="fas fa-shopping-cart"></i> Buy Now
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('loadProducts Error:', error);
    productsGrid.innerHTML = `<div class="text-center text-danger" style="grid-column: 1/-1;">Failed to load products. ${error.message}</div>`;
  }
}

window.buyProduct = async (id, title, price) => {
  if (confirm(`Confirm purchase of ${title} for $${price}? (Dummy Payment)`)) {
    try {
      await apiCall('/orders', 'POST', {
        products: [{ product: id, quantity: 1 }],
        shippingAddress: 'Dummy Address 123'
      });
      showToast('Order Placed', `Purchase of ${title} successful!`, 'success');
      loadProducts();
    } catch (error) {
      showAlert(error.message);
    }
  }
};

// --- Admin Logic ---

async function loadAdminProducts() {
  const adminProductsBody = document.getElementById('adminProductsBody');
  if (!adminProductsBody) return;

  try {
    const products = await apiCall('/products');
    
    adminProductsBody.innerHTML = products.map(product => `
      <tr>
        <td data-label="Product">
          <div class="flex items-center gap-2">
            <img src="${product.image ? (product.image.startsWith('data:') || product.image.startsWith('http') ? product.image : BASE_URL + product.image) : 'https://via.placeholder.com/40x40'}" style="width: 40px; height: 40px; border-radius: 8px; object-fit: cover;">
            <strong>${product.title}</strong>
          </div>
        </td>
        <td data-label="Category"><span class="badge badge-user">${product.category}</span></td>
        <td data-label="Price">$${product.price.toFixed(2)}</td>
        <td data-label="Stock">
          <span class="stock-badge ${product.stock <= 0 ? 'stock-out' : product.stock < 10 ? 'stock-low' : ''}">
            ${product.stock}
          </span>
        </td>
        <td data-label="Actions">
          <div class="flex gap-2">
            <button class="btn btn-small btn-secondary" onclick="editProduct('${product._id}', '${product.title.replace(/'/g, "\\'")}', '${product.description.replace(/'/g, "\\'")}', '${product.image}', ${product.price}, ${product.stock}, '${product.category}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-small btn-danger" onclick="deleteProduct('${product._id}')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    adminProductsBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Failed to load.</td></tr>`;
  }
}

async function loadAdminOrders() {
  const adminOrdersBody = document.getElementById('adminOrdersBody');
  if (!adminOrdersBody) return;

  try {
    const orders = await apiCall('/orders');
    adminOrdersBody.innerHTML = orders.map(order => `
      <tr>
        <td data-label="Order ID"><small>${order._id}</small></td>
        <td data-label="User">${order.user?.name || 'Deleted User'}</td>
        <td data-label="Amount">$${order.totalAmount.toFixed(2)}</td>
        <td data-label="Status">
          <select class="form-control btn-small" onchange="updateOrderStatus('${order._id}', this.value)" style="width: auto;">
            <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td data-label="Actions">
           <button class="btn btn-small btn-secondary" onclick="showAlert('Address: ${order.shippingAddress}', 'success')"><i class="fas fa-info-circle"></i></button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    adminOrdersBody.innerHTML = `<tr><td colspan="5" class="text-center">Error loading orders.</td></tr>`;
  }
}

window.updateOrderStatus = async (id, status) => {
  try {
    await apiCall(`/orders/${id}/status`, 'PATCH', { status });
    if (status === 'Delivered') {
      showToast('Order Delivered', 'The order has been marked as delivered and revenue added.', 'success');
    } else {
      showToast('Status Updated', `Order status changed to ${status}`, 'info');
    }
    loadAdminStats();
  } catch (error) {
    showAlert(error.message);
  }
};

async function loadAdminUsers() {
  const adminUsersBody = document.getElementById('adminUsersBody');
  if (!adminUsersBody) return;

  try {
    const users = await apiCall('/users');
    
    adminUsersBody.innerHTML = users.map(u => `
      <tr>
        <td data-label="Name"><strong>${u.name}</strong></td>
        <td data-label="Email">${u.email}</td>
        <td data-label="Role"><span class="badge ${u.role === 'Admin' ? 'badge-admin' : 'badge-user'}">${u.role}</span></td>
        <td data-label="Status">
          <span class="badge ${u.isBlocked ? 'badge-danger' : 'badge-user'}">${u.isBlocked ? 'Blocked' : 'Active'}</span>
        </td>
        <td data-label="Actions">
          <div class="flex gap-2">
            <button class="btn btn-small ${u.isBlocked ? 'btn-primary' : 'btn-danger'}" onclick="blockUser('${u._id}')" ${u.role === 'Admin' ? 'disabled' : ''}>
              <i class="fas ${u.isBlocked ? 'fa-user-check' : 'fa-user-slash'}"></i>
            </button>
            <button class="btn btn-small btn-danger" onclick="deleteUser('${u._id}')" ${u.role === 'Admin' ? 'disabled' : ''}>
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    adminUsersBody.innerHTML = `<tr><td colspan="5" class="text-center">Error loading users.</td></tr>`;
  }
}

window.blockUser = async (id) => {
  try {
    await apiCall(`/users/${id}/block`, 'PATCH');
    showAlert('User status updated', 'success');
    loadAdminUsers();
  } catch (error) {
    showAlert(error.message);
  }
};

async function loadAdminStats() {
  const stats = await apiCall('/orders/stats');
  document.getElementById('statTotalOrders').textContent = stats.totalOrders;
  document.getElementById('statTotalRevenue').textContent = `$${stats.totalRevenue.toFixed(2)}`;
  document.getElementById('statPendingOrders').textContent = stats.pendingOrders;
}

function setupAdminModals() {
  const modal = document.getElementById('productModal');
  const openBtn = document.getElementById('openAddProductModalBtn');
  const closeBtn = document.getElementById('closeModalBtn');
  const form = document.getElementById('productForm');
  const imageInput = document.getElementById('productImage');
  const previewContainer = document.getElementById('imagePreviewContainer');
  const previewImg = document.getElementById('imagePreview');

  if (!modal || !openBtn || !closeBtn || !form) return;

  openBtn.addEventListener('click', () => {
    document.getElementById('modalTitle').textContent = 'Add New Product';
    form.reset();
    document.getElementById('productId').value = '';
    previewContainer.classList.add('d-none');
    modal.style.display = 'flex';
  });

  closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  window.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });

  // Image Preview Logic
  if (imageInput) {
    imageInput.addEventListener('change', function() {
      const file = this.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
          previewImg.src = e.target.result;
          previewContainer.classList.remove('d-none');
        }
        reader.readAsDataURL(file);
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('productId').value;
    const title = document.getElementById('productTitle').value;
    const description = document.getElementById('productDescription').value;
    const price = document.getElementById('productPrice').value;
    const stock = document.getElementById('productStock').value;
    const category = document.getElementById('productCategory').value;
    const imageFile = imageInput.files[0];

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('stock', stock);
    formData.append('category', category);
    
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      if (id) {
        await apiCall(`/products/${id}`, 'PUT', formData);
        showAlert('Product updated successfully', 'success');
      } else {
        await apiCall('/products', 'POST', formData);
        showAlert('Product created successfully', 'success');
      }
      modal.style.display = 'none';
      loadAdminProducts();
      form.reset();
    } catch (error) {
      showAlert(error.message);
    }
  });
}

window.editProduct = (id, title, description, image, price, stock, category) => {
  const modal = document.getElementById('productModal');
  const previewContainer = document.getElementById('imagePreviewContainer');
  const previewImg = document.getElementById('imagePreview');
  
  document.getElementById('modalTitle').textContent = 'Edit Product';
  document.getElementById('productId').value = id;
  document.getElementById('productTitle').value = title;
  document.getElementById('productDescription').value = description;
  document.getElementById('productPrice').value = price;
  document.getElementById('productStock').value = stock;
  document.getElementById('productCategory').value = category;
  
  if (image && image !== 'null' && image !== 'undefined') {
    previewImg.src = image.startsWith('data:') || image.startsWith('http') ? image : `${BASE_URL}${image}`;
    previewContainer.classList.remove('d-none');
  } else {
    previewContainer.classList.add('d-none');
  }
  
  modal.style.display = 'flex';
};

window.deleteProduct = async (id) => {
  if (confirm('Are you sure you want to delete this product?')) {
    try {
      await apiCall(`/products/${id}`, 'DELETE');
      showAlert('Product removed from inventory', 'success');
      loadAdminProducts();
    } catch (error) {
      showAlert(error.message);
    }
  }
};

window.deleteUser = async (id) => {
  if (confirm('Are you sure you want to delete this user account?')) {
    try {
      await apiCall(`/users/${id}`, 'DELETE');
      showAlert('User account deleted', 'success');
      loadAdminUsers();
    } catch (error) {
      showAlert(error.message);
    }
  }
};

// --- PDF Generation ---
function setupPdfGeneration() {
  const pdfBtn = document.getElementById('generatePdfBtn');
  if (!pdfBtn) return;

  pdfBtn.addEventListener('click', async () => {
    try {
      const products = await apiCall('/products');
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(79, 70, 229);
      doc.text('ProductX Inventory', 14, 22);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
      doc.text(`Total Items: ${products.length}`, 14, 35);
      
      const tableColumn = ["Product Title", "Category", "Price", "Stock", "Date Added"];
      const tableRows = products.map(p => [
        p.title,
        p.category,
        `$${p.price.toFixed(2)}`,
        p.stock.toString(),
        new Date(p.createdAt).toLocaleDateString()
      ]);

      doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 45,
        theme: 'striped',
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
        styles: { font: "helvetica", fontSize: 9 },
        alternateRowStyles: { fillColor: [248, 250, 252] }
      });

      doc.save('ProductX_Inventory_Report.pdf');
      showAlert('PDF report generated successfully', 'success');
    } catch (error) {
      showAlert('Failed to generate report: ' + error.message);
    }
  });
}

