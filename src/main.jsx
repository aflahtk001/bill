import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import App from './App.jsx';
import PaymentPage from './PaymentPage.jsx';
import './styles.css';

const isPaymentPage = ['/pay', '/pay/'].includes(window.location.pathname);
createRoot(document.getElementById('root')).render(isPaymentPage ? <PaymentPage /> : <App />);
