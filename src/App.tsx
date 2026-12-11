import { Navigate, Outlet, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import { useSiteMode } from './lib/mode'
import AnniversaryEditPage from './pages/AnniversaryEditPage'
import AnniversaryPage from './pages/AnniversaryPage'
import BucketListPage from './pages/BucketListPage'
import CountdownPage from './pages/CountdownPage'
import EventFormPage from './pages/EventFormPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import MomentFormPage from './pages/MomentFormPage'
import MomentPage from './pages/MomentPage'

/** During the anniversary week, only the anniversary experience exists. */
function RegularOnly() {
  return useSiteMode() === 'anniversary' ? <Navigate to="/" replace /> : <Outlet />
}

function Home() {
  return useSiteMode() === 'anniversary' ? <AnniversaryPage /> : <HomePage />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          {/* Stays reachable after the anniversary week, just not the star of the show. */}
          <Route path="anniversary" element={<AnniversaryPage />} />
          <Route path="anniversary/edit" element={<AnniversaryEditPage />} />
          <Route element={<RegularOnly />}>
            <Route path="moments/new" element={<MomentFormPage />} />
            <Route path="moments/:id" element={<MomentPage />} />
            <Route path="moments/:id/edit" element={<MomentFormPage />} />
            <Route path="countdown" element={<CountdownPage />} />
            <Route path="countdown/new" element={<EventFormPage />} />
            <Route path="countdown/:id/edit" element={<EventFormPage />} />
            <Route path="bucket-list" element={<BucketListPage />} />
            <Route path="map" element={<MapPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
