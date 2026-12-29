import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import { CustomerStatusPage } from './CustomerStatusPage';
import { OrderListPage } from './OrderListPage';
import { OrderPage } from './OrderPage';
import { StaffLayout } from './StaffLayout';
import { TodayPage } from './TodayPage';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <Routes>
      <Route element={<StaffLayout />}>
        <Route index element={<OrderListPage />} />
        <Route path="today" element={<TodayPage />} />
        <Route path="orders/:reference" element={<OrderPage />} />
      </Route>
      {/* Outside the staff layout, so customers never see staff links. */}
      <Route path="status" element={<CustomerStatusPage />} />
      <Route path="*" element={<main>Page not found.</main>} />
    </Routes>
  </BrowserRouter>,
);
