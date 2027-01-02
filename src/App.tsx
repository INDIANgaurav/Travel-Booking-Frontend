import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { useEffect, Suspense, lazy } from 'react'
import {  selectIsAuthenticated, selectCurrentUser, selectShowAgentOnboarding, logout, logoutUserThunk, updateToken, updateProfileData } from './store/authSlice'

// Core Shell & Instant Home Page
import LandingPage from './pages/public/LandingPage'
import GlobalMobileBottomNav from './components/layout/GlobalMobileBottomNav'
import NetworkStatus from './components/common/NetworkStatus'
const B2CAIChatbot = lazy(() => import('./components/common/B2CAIChatbot'))
import PageSkeleton from './components/common/PageSkeleton'
import ErrorBoundary from './components/common/ErrorBoundary'

// Lazy-Loaded Public Sub-Pages & Layouts
const DashboardLayout = lazy(() => import('./layouts/DashboardLayout'))
const FlightTicket = lazy(() => import('./pages/dashboard/user/FlightTicket'))
const FlightInvoice = lazy(() => import('./pages/dashboard/user/FlightInvoice'))
const PlaceholderPage = lazy(() => import('./pages/dashboard/user/PlaceholderPage'))
const SearchResultsPage = lazy(() => import('./pages/dashboard/user/SearchResultsPage'))

const BookingsPage = lazy(() => import('./pages/dashboard/user/BookingsPage'))
const ProfilePage = lazy(() => import('./pages/dashboard/user/ProfilePage'))
const WalletPage = lazy(() => import('./pages/dashboard/user/WalletPage'))
const WishlistPage = lazy(() => import('./pages/dashboard/user/WishlistPage'))
const PropertiesPage = lazy(() => import('./pages/dashboard/user/PropertiesPage'))
const FlightSearchResults = lazy(() => import('./pages/public/FlightSearchResults'))
const FlightBookingPage = lazy(() => import('./pages/public/FlightBookingPage'))
const ForgotPasswordPage = lazy(() => import('./pages/public/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/public/ResetPasswordPage'))
const PartnerConnect = lazy(() => import('./pages/dashboard/partner/PartnerConnect'))
const HotelSearchResults = lazy(() => import('./pages/public/HotelSearchResults'))
const HotelDetailsPage = lazy(() => import('./pages/public/HotelDetailsPage'))
const HotelCheckout = lazy(() => import('./pages/public/HotelCheckout'))
const HotelBookingSuccess = lazy(() => import('./pages/public/HotelBookingSuccess'))
const PendingApprovalPage = lazy(() => import('./pages/public/PendingApprovalPage'))
const FeatureComingSoonPage = lazy(() => import('./pages/public/FeatureComingSoonPage'))
const InactiveAccountPage = lazy(() => import('./pages/public/InactiveAccountPage'))
const AgentSignUpPage = lazy(() => import('./pages/public/AgentSignUpPage'))
const RetailAgentLoginPage = lazy(() => import('./pages/public/RetailAgentLoginPage'))
const DynamicPageViewer = lazy(() => import('./pages/public/DynamicPageViewer'))

// Lazy-Loaded Portal Layouts
const B2BDashboardLayout = lazy(() => import('./layouts/B2BDashboardLayout'))
const SupplierDashboardLayout = lazy(() => import('./layouts/SupplierDashboardLayout'))
const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const SubAdminLayout = lazy(() => import('./layouts/SubAdminLayout'))
const AgentLayout = lazy(() => import('./layouts/AgentLayout'))

// Lazy-Loaded B2B Agent Modules
const B2BAgentHomePage = lazy(() => import('./pages/public/B2BAgentHomePage'))
const B2BAgentCheckout = lazy(() => import('./pages/public/B2BAgentCheckout'))
const B2BDocsPage = lazy(() => import('./pages/public/B2BDocsPage'))
const B2BAgentDashboard = lazy(() => import('./pages/public/B2BAgentDashboard'))
const B2BBankDetails = lazy(() => import('./pages/public/B2BBankDetails'))
const B2BWalletPage = lazy(() => import('./pages/public/B2BWalletPage'))
const B2BPaxCalendar = lazy(() => import('./pages/public/B2BPaxCalendar'))
const B2BInvoice = lazy(() => import('./pages/public/B2BInvoice'))
const B2BCreditNote = lazy(() => import('./pages/public/B2BCreditNote'))
const B2BDebitNote = lazy(() => import('./pages/public/B2BDebitNote'))
const B2BGstInvoice = lazy(() => import('./pages/public/B2BGstInvoice'))
const B2BOfflineBooking = lazy(() => import('./pages/public/B2BOfflineBooking'))
const B2BMarkup = lazy(() => import('./pages/public/B2BMarkup'))
const B2BAccountStatement = lazy(() => import('./pages/public/B2BAccountStatement'))
const B2BBookingStatus = lazy(() => import('./pages/public/B2BBookingStatus'))
const B2BManageBooking = lazy(() => import('./pages/public/B2BManageBooking'))
const AgentDashboard = lazy(() => import('./pages/dashboard/agent/AgentDashboard'))
const AgentGroupBookings = lazy(() => import('./pages/dashboard/agent/AgentGroupBookings'))
const ManageGroupBooking = lazy(() => import('./pages/dashboard/agent/ManageGroupBooking'))

// Lazy-Loaded Supplier Portal Modules
const SupplierLoginPage = lazy(() => import('./pages/public/SupplierLoginPage'))
const SupplierDashboard = lazy(() => import('./pages/supplier/SupplierDashboard'))
const SupplierPromoCodes = lazy(() => import('./pages/dashboard/supplier/marketing/SupplierPromoCodes'))
const SeriesFareManager = lazy(() => import('./pages/supplier/SeriesFareManager'))
const SupplierUserManagement = lazy(() => import('./pages/supplier/SupplierUserManagement'))
const SupplierBookingHistory = lazy(() => import('./pages/supplier/SupplierBookingHistory'))
const SupplierQueueHistory = lazy(() => import('./pages/supplier/SupplierQueueHistory'))
const SupplierWalletPage = lazy(() => import('./pages/supplier/SupplierWalletPage'))

// Lazy-Loaded Admin & Treasury Modules
const AdminLoginPage = lazy(() => import('./pages/public/AdminLoginPage'))
const AdminDashboard = lazy(() => import('./pages/dashboard/admin/AdminDashboard'))
const AdminPendingUsers = lazy(() => import('./pages/dashboard/admin/AdminPendingUsers'))
const AdminManageUsers = lazy(() => import('./pages/dashboard/admin/AdminManageUsers'))
const AdminUsers = lazy(() => import('./pages/dashboard/admin/AdminUsers'))
const AdminPendingQueue = lazy(() => import('./pages/dashboard/admin/AdminPendingQueue'))
const AdminBookings = lazy(() => import('./pages/dashboard/admin/AdminBookings'))
const AdminProfile = lazy(() => import('./pages/dashboard/admin/AdminProfile'))
const AdminFinance = lazy(() => import('./pages/dashboard/admin/AdminFinance'))
const AdminLedger = lazy(() => import('./pages/dashboard/admin/AdminLedger'))
const SupplierManagement = lazy(() => import('./pages/dashboard/admin/SupplierManagement'))
const CugSuppliersManager = lazy(() => import('./pages/dashboard/admin/CugSuppliersManager'))
const AdminInventory = lazy(() => import('./pages/dashboard/admin/AdminInventory'))
const AdminSubAdmins = lazy(() => import('./pages/dashboard/admin/AdminSubAdmins'))
const AdminB2BPartners = lazy(() => import('./pages/dashboard/admin/AdminB2BPartners'))
const AdminRoleMaster = lazy(() => import('./pages/dashboard/admin/settings/AdminRoleMaster'))
const AdminPGMapping = lazy(() => import('./pages/dashboard/admin/settings/AdminPGMapping'))
const AdminDynamicPages = lazy(() => import('./pages/dashboard/admin/settings/AdminDynamicPages'))
const AdminGeneralSettings = lazy(() => import('./pages/dashboard/admin/settings/AdminGeneralSettings'))
const AdminNotifications = lazy(() => import('./pages/dashboard/admin/AdminNotifications'))
const AdminB2BRequests = lazy(() => import('./pages/dashboard/admin/AdminB2BRequests'))
const AdminGroupBookings = lazy(() => import('./pages/dashboard/admin/AdminGroupBookings'))
const AdminUserProfile = lazy(() => import('./pages/dashboard/admin/AdminUserProfile'))
const AdminFDMaker = lazy(() => import('./pages/dashboard/admin/AdminFDMaker'))
const AdminFDReport = lazy(() => import('./pages/dashboard/admin/AdminFDReport'))
const AdminFDArchive = lazy(() => import('./pages/dashboard/admin/AdminFDArchive'))
const AdminFDSlowMovingSector = lazy(() => import('./pages/dashboard/admin/AdminFDSlowMovingSector'))
const AdminPromoCodes = lazy(() => import('./pages/dashboard/admin/marketing/AdminPromoCodes'))
const AdminFestiveBanners = lazy(() => import('./pages/dashboard/admin/marketing/AdminFestiveBanners'))
const AdminAnnouncements = lazy(() => import('./pages/dashboard/admin/settings/AdminAnnouncements'))
const AdminOfflineTopUps = lazy(() => import('./pages/dashboard/admin/AdminOfflineTopUps'))
const AdminWithdrawals = lazy(() => import('./pages/dashboard/admin/AdminWithdrawals'))
const AdminCommissionList = lazy(() => import('./pages/dashboard/admin/commissions/AdminCommissionList'))
const AdminCommissionAdd = lazy(() => import('./pages/dashboard/admin/commissions/AdminCommissionAdd'))
const AdminCommissionGroups = lazy(() => import('./pages/dashboard/admin/commissions/AdminCommissionGroups'))
const AdminBankAccounts = lazy(() => import('./pages/dashboard/admin/treasury/AdminBankAccounts'))
const AdminRecordPayment = lazy(() => import('./pages/dashboard/admin/treasury/AdminRecordPayment'))
const AdminSettlementQueue = lazy(() => import('./pages/dashboard/admin/treasury/AdminSettlementQueue'))
const AdminInvoiceCenter = lazy(() => import('./pages/dashboard/admin/treasury/AdminInvoiceCenter'))
const AdminFlightSalesReport = lazy(() => import('./pages/dashboard/admin/reports/AdminFlightSalesReport'))
const AdminDebitNoteReport = lazy(() => import('./pages/dashboard/admin/reports/AdminDebitNoteReport'))
const AdminCreditNoteReport = lazy(() => import('./pages/dashboard/admin/reports/AdminCreditNoteReport'))
const AdminCancellationHistory = lazy(() => import('./pages/dashboard/admin/reports/AdminCancellationHistory'))
const AdminHotelCancellations = lazy(() => import('./pages/dashboard/admin/reports/AdminHotelCancellations'))
const AdminPGReport = lazy(() => import('./pages/dashboard/admin/reports/AdminPGReport'))
const AdminAgentOutstanding = lazy(() => import('./pages/dashboard/admin/reports/AdminAgentOutstanding'))
const AdminAgentActivation = lazy(() => import('./pages/dashboard/admin/reports/AdminAgentActivation'))
const AdminSupplierMapping = lazy(() => import('./pages/dashboard/admin/reports/AdminSupplierMapping'))
const AdminFareQuoteReport = lazy(() => import('./pages/dashboard/admin/reports/AdminFareQuoteReport'))
const AdminPassengerCalendar = lazy(() => import('./pages/dashboard/admin/reports/AdminPassengerCalendar'))
const AgentAnalytics = lazy(() => import('./pages/dashboard/admin/AgentAnalytics'))
const CancellationsManager = lazy(() => import('./pages/dashboard/admin/CancellationsManager'))
const SubAdminDashboard = lazy(() => import('./pages/dashboard/subadmin/SubAdminDashboard'))
const Helpdesk = lazy(() => import('./pages/dashboard/common/Helpdesk'))
const AdminHelpdesk = lazy(() => import('./pages/dashboard/admin/AdminHelpdesk'))

import { Toaster, ToastBar, toast } from 'react-hot-toast'
const AgentOnboardingModal = lazy(() => import('./components/agent/AgentOnboardingModal'))
import { ConfirmProvider } from './context/ConfirmContext'

function App() {
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const user = useSelector(selectCurrentUser)
  const showAgentOnboarding = useSelector(selectShowAgentOnboarding)
  const dispatch = useDispatch()

  useEffect(() => {
    const handleUnauthorized = () => {
      dispatch(logout());
      dispatch(logoutUserThunk() as any);
    };
    const handleTokenRefreshed = (e: any) => {
      const detail = e.detail;
      if (detail) {
        dispatch(updateToken(detail));
      }
    };
    window.addEventListener('auth-unauthorized', handleUnauthorized);
    window.addEventListener('auth-token-refreshed', handleTokenRefreshed);
    return () => {
      window.removeEventListener('auth-unauthorized', handleUnauthorized);
      window.removeEventListener('auth-token-refreshed', handleTokenRefreshed);
    };
  }, [dispatch]);

  // Validate token on app load if authenticated and sync user profile/balance
  useEffect(() => {
    if (isAuthenticated) {
      import('./services/api').then(({ default: api }) => {
        api.get('/api/users/profile')
          .then((res) => {
            if (res.data) {
              dispatch(updateProfileData(res.data));
            }
          })
          .catch(() => {
            // If it fails (e.g. 401), the interceptor will automatically trigger 'auth-unauthorized'
          });
      });
    }
  }, [isAuthenticated, dispatch]);

  const getRedirectPath = (roles: string[] = []) => {
    if (roles.includes('SUPER_ADMIN')) return '/admin';
    if (roles.includes('SUB_ADMIN')) return '/sub-admin';
    if (roles.includes('B2B_AGENT') || roles.includes('SELLER')) return '/b2b/home';
    if (roles.includes('SUPPLIER_AGENT') || roles.includes('SUPPLIER_STAFF')) return '/supplier-portal/dashboard';
    return '/';
  };

  const HomeRoute = () => {
    if (isAuthenticated && user) {
      if (user.roles?.includes('B2B_AGENT') || user.roles?.includes('SELLER')) {
        return <Navigate to="/b2b/home" replace />;
      }
      if (user.roles?.includes('SUPPLIER_AGENT') || user.roles?.includes('SUPPLIER_STAFF')) {
        return <Navigate to="/supplier-portal/dashboard" replace />;
      }
    }
    return <LandingPage />;
  };

  // A simple wrapper to protect routes
  const ProtectedRoute = ({ children, allowedRoles }: { children?: React.ReactNode, allowedRoles?: string[] }) => {
    if (!isAuthenticated) {
      const path = typeof window !== 'undefined' ? window.location.pathname : '';
      if (path.startsWith('/admin') || path.startsWith('/sub-admin') || (allowedRoles?.includes('SUPER_ADMIN') && !allowedRoles?.includes('USER') && !allowedRoles?.includes('B2B_AGENT'))) {
        return <Navigate to="/admin/login" replace />;
      }
      if (path.startsWith('/supplier') || (allowedRoles?.includes('SUPPLIER_AGENT') && !allowedRoles?.includes('USER') && !allowedRoles?.includes('B2B_AGENT'))) {
        return <Navigate to="/supplier/login" replace />;
      }
      if (path.startsWith('/b2b') || path.startsWith('/agent-portal') || (allowedRoles?.includes('B2B_AGENT') && !allowedRoles?.includes('USER'))) {
        return <Navigate to="/b2b/login" replace />;
      }
      const justLoggedOut = typeof window !== 'undefined' && sessionStorage.getItem('tc_just_logged_out') === '1';
      return <Navigate to={justLoggedOut ? '/' : '/?login=true'} replace />;
    }
    if (user && user.isActive === false) return <Navigate to="/inactive-account" replace />
    if (user && user.roles && user.roles.includes('B2B_AGENT') && (user.agentStatus === 'PENDING' || user.agentStatus === 'INCOMPLETE')) {
      return <Navigate to="/pending-approval" replace />
    }
    if (allowedRoles && user && user.roles && !user.roles.some((role: string) => allowedRoles.includes(role))) {
      return <Navigate to={getRedirectPath(user.roles)} replace /> // Prevent redirect loop
    }
    return <>{children ? children : <Outlet />}</>
  }

  return (
    <ConfirmProvider>
      <BrowserRouter>
        <Toaster 
          position="top-right" 
          containerStyle={{ zIndex: 999999 }}
          toastOptions={{
            style: {
              background: '#18181b', // zinc-900
              border: '1px solid #27272a', // zinc-800
              color: '#fafafa', // zinc-50
              borderRadius: '12px',
              padding: '12px 20px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              fontWeight: 500,
              fontSize: '14px',
              letterSpacing: '-0.01em',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#18181b',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#18181b',
              },
            },
          }}
        >
          {(t) => (
            <ToastBar toast={t}>
              {({ icon, message }) => (
                <div className="flex items-center gap-2 w-full">
                  {icon}
                  <div className="flex-1 text-left">{message}</div>
                  <button
                    type="button"
                    onClick={() => toast.dismiss(t.id)}
                    aria-label="Close notification"
                    className="ml-1 p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 leading-none text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>
              )}
            </ToastBar>
          )}
        </Toaster>
      <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
      {showAgentOnboarding && <AgentOnboardingModal isOpen={showAgentOnboarding} />}
      <Routes>
        {/* Partner Routes */}
        <Route path="/partner/connect" element={<PartnerConnect />} />

        {/* Public Routes */}
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<Navigate to="/?login=true" replace />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/flights" element={<FlightSearchResults />} />
        <Route path="/flights/search" element={<FlightSearchResults />} />
        <Route path="/flights/booking" element={<FlightBookingPage />} />
        <Route path="/hotels/search" element={<HotelSearchResults />} />
        <Route path="/hotels/details" element={<HotelDetailsPage />} />
        <Route path="/hotels/checkout" element={<HotelCheckout />} />
        <Route path="/hotels/success" element={<HotelBookingSuccess />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:resettoken" element={<ResetPasswordPage />} />
        <Route path="/partner-connect" element={<PartnerConnect />} />
        <Route path="/pending-approval" element={<PendingApprovalPage />} />
        <Route path="/inactive-account" element={<InactiveAccountPage />} />
        <Route path="/page/:pageName" element={<DynamicPageViewer />} />
        <Route path="/api-docs" element={<B2BDocsPage />} />
        <Route path="/ticket/:id" element={<FlightTicket />} />
        <Route path="/invoice/:id" element={<FlightInvoice />} />

        {/* New Agent Sign Up, Agent Login, Agent B2B Engine & Supplier Login Public Routes */}
        <Route path="/b2b" element={<Navigate to="/b2b/home" replace />} />
        <Route path="/agent/login" element={<Navigate to="/b2b/login" replace />} />
        <Route path="/b2b/coming-soon" element={<FeatureComingSoonPage />} />
        <Route path="/b2b/signup" element={<AgentSignUpPage />} />
        <Route path="/b2b/login" element={<RetailAgentLoginPage />} />
        
        {/* Protected B2B Agent Engine & Inner Tools */}
        <Route element={<ProtectedRoute allowedRoles={['B2B_AGENT', 'SELLER', 'SUPPLIER_AGENT', 'SUPER_ADMIN', 'SUB_ADMIN']} />}>
          <Route path="/b2b/home" element={<B2BAgentHomePage />} />
          <Route path="/b2b/checkout" element={<B2BAgentCheckout />} />
          <Route element={<B2BDashboardLayout />}>
            <Route path="/b2b/account-statement" element={<B2BAccountStatement />} />
            <Route path="/b2b/markup" element={<B2BMarkup />} />
            <Route path="/b2b/booking-status" element={<B2BBookingStatus />} />
            <Route path="/b2b/manage-booking" element={<B2BManageBooking />} />
            <Route path="/b2b/group-bookings" element={<AgentGroupBookings />} />
            <Route path="/b2b/group-bookings/:id" element={<ManageGroupBooking />} />
            <Route path="/b2b/profile" element={<ProfilePage />} />
            <Route path="/b2b/dashboard" element={<B2BAgentDashboard />}>
              <Route path="bank-details" element={<B2BBankDetails />} />
              <Route path="wallet" element={<B2BWalletPage />} />
              <Route path="pax-calendar" element={<B2BPaxCalendar />} />
              <Route path="invoice" element={<B2BInvoice />} />
              <Route path="invoice/:id" element={<FlightInvoice />} />
              <Route path="credit-note" element={<B2BCreditNote />} />
              <Route path="debit-note" element={<B2BDebitNote />} />
              <Route path="gst-invoice" element={<B2BGstInvoice />} />
              <Route path="offline-booking" element={<B2BOfflineBooking />} />
              <Route path="markup" element={<B2BMarkup />} />
            </Route>
          </Route>
        </Route>

        <Route path="/supplier/login" element={<SupplierLoginPage />} />

        {/* Supplier Portal Routes (New Real Agent / Supplier UI) */}
        <Route path="/supplier-portal" element={<ProtectedRoute allowedRoles={['SUPPLIER_AGENT', 'SUPPLIER_STAFF']} />}>
          <Route element={<SupplierDashboardLayout />}>
            <Route index element={<Navigate to="/supplier-portal/dashboard" replace />} />
            <Route path="dashboard" element={<SupplierDashboard />} />
            <Route path="series-fare" element={<SeriesFareManager />} />
            <Route path="marketing/promos" element={<SupplierPromoCodes />} />
            <Route path="users" element={<SupplierUserManagement />} />
            <Route path="history" element={<SupplierBookingHistory />} />
            <Route path="ledger" element={<SupplierWalletPage />} />
            <Route path="wallet" element={<SupplierWalletPage />} />
            <Route path="series-queue" element={<SupplierQueueHistory />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Protected User Routes */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute allowedRoles={['USER', 'SUPER_ADMIN', 'SUB_ADMIN', 'B2B_AGENT']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/" replace />} />
          <Route path="home" element={<Navigate to="/" replace />} />
          <Route path="search" element={<SearchResultsPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="user/profile" element={<Navigate to="/dashboard/profile" replace />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="properties" element={<PropertiesPage />} />
          <Route path="ticket/:id" element={<FlightTicket />} />
          <Route path="invoice/:id" element={<FlightInvoice />} />
          <Route path="helpdesk" element={<Helpdesk />} />
        </Route>

        {/* Legacy Agent Portal Routes -> Redirect to B2B Portal */}
        <Route path="/agent-portal" element={<Navigate to="/b2b/home" replace />} />
        <Route path="/agent-portal/*" element={<Navigate to="/b2b/home" replace />} />
        
        {/* Sub Admin Routes */}
        <Route 
          path="/sub-admin" 
          element={
            <ProtectedRoute allowedRoles={['SUB_ADMIN']}>
              <SubAdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/sub-admin/dashboard" replace />} />
          <Route path="dashboard" element={<SubAdminDashboard />} />
          {/* Sales */}
          <Route path="sales/leads" element={<PlaceholderPage title="Lead Management" />} />
          <Route path="sales/packages" element={<PlaceholderPage title="Package Promotion" />} />
          <Route path="sales/agents" element={<PlaceholderPage title="Agent Onboarding" />} />
          {/* Ops */}
          <Route path="ops/verification" element={<PlaceholderPage title="Booking Verification" />} />
          <Route path="ops/tickets" element={<PlaceholderPage title="Ticket Management" />} />
          <Route path="ops/properties" element={<AdminInventory />} />
          <Route path="ops/coordination" element={<PlaceholderPage title="Travel Coordination" />} />
          {/* Support */}
          <Route path="support/queries" element={<PlaceholderPage title="Query Management" />} />
          <Route path="support/assistance" element={<PlaceholderPage title="Booking Assistance" />} />
          <Route path="support/refunds" element={<PlaceholderPage title="Refund Support" />} />
          {/* Accounts */}
          <Route path="accounts/transactions" element={<PlaceholderPage title="Transaction Monitor" />} />
          <Route path="accounts/invoices" element={<PlaceholderPage title="Invoice Generation" />} />
          <Route path="accounts/reconciliation" element={<PlaceholderPage title="Payment Reconciliation" />} />
        </Route>

        {/* Admin Routes */}
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="queue" element={<AdminPendingQueue />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="pending-users" element={<AdminPendingUsers />} />
          <Route path="manage-users" element={<AdminManageUsers />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="user-profile/:id" element={<AdminUserProfile />} />
          <Route path="sub-admins" element={<AdminSubAdmins />} />
          <Route path="b2b-requests" element={<AdminB2BRequests />} />
          <Route path="group-bookings" element={<AdminGroupBookings />} />
          <Route path="cancellations" element={<CancellationsManager />} />
          <Route path="offline-topups" element={<AdminOfflineTopUps />} />
          <Route path="withdrawals" element={<AdminWithdrawals />} />
          <Route path="commissions" element={<AdminCommissionList />} />
          <Route path="commissions/add" element={<AdminCommissionAdd />} />
          <Route path="commissions/groups" element={<AdminCommissionGroups />} />
          <Route path="treasury/banks" element={<AdminBankAccounts />} />
          <Route path="treasury/record-payment" element={<AdminRecordPayment />} />
          <Route path="treasury/queue" element={<AdminSettlementQueue />} />
          <Route path="treasury/invoices" element={<AdminInvoiceCenter />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="finance" element={<AdminFinance />} />
          <Route path="ledger" element={<AdminLedger />} />
          <Route path="helpdesk" element={<AdminHelpdesk />} />
          <Route path="suppliers" element={<SupplierManagement />} />
          <Route path="cug-suppliers" element={<CugSuppliersManager />} />
          <Route path="marketing/promos" element={<AdminPromoCodes />} />
          <Route path="marketing/banners" element={<AdminFestiveBanners />} />
          <Route path="marketing/announcements" element={<AdminAnnouncements />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="fd-maker" element={<AdminFDMaker />} />
          <Route path="fd-report" element={<AdminFDReport />} />
          <Route path="fd-archive" element={<AdminFDArchive />} />
          <Route path="fd-slow-moving" element={<AdminFDSlowMovingSector />} />
          <Route path="b2b-partners" element={<AdminB2BPartners />} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="settings/roles" element={<AdminRoleMaster />} />
          <Route path="settings/pg-mapping" element={<AdminPGMapping />} />
          <Route path="settings/pages" element={<AdminDynamicPages />} />
          <Route path="settings/general" element={<AdminGeneralSettings />} />
          
          {/* Reports */}
          <Route path="reports/passenger-calendar" element={<AdminPassengerCalendar />} />
          <Route path="reports/fare-quotes" element={<AdminFareQuoteReport />} />
          <Route path="reports/debit-notes" element={<AdminDebitNoteReport />} />
          <Route path="reports/credit-notes" element={<AdminCreditNoteReport />} />
          <Route path="reports/flight-sales" element={<AdminFlightSalesReport />} />
          <Route path="reports/cancellations" element={<AdminCancellationHistory />} />
          <Route path="reports/hotel-cancellations" element={<AdminHotelCancellations />} />
          <Route path="reports/pg-reports" element={<AdminPGReport />} />
          <Route path="reports/agent-outstanding" element={<AdminAgentOutstanding />} />
          <Route path="reports/agent-activation" element={<AdminAgentActivation />} />
          <Route path="reports/supplier-mapping" element={<AdminSupplierMapping />} />
          <Route path="reports/agent-analytics" element={<AgentAnalytics />} />

          <Route path="ticket/:id" element={<FlightTicket />} />
          <Route path="invoice/:id" element={<FlightInvoice />} />
        </Route>
      </Routes>
      </Suspense>
      </ErrorBoundary>
      <GlobalMobileBottomNav />
      <Suspense fallback={null}>
        <B2CAIChatbot />
      </Suspense>
      <NetworkStatus />
      </BrowserRouter>
    </ConfirmProvider>
  )
}

export default App

