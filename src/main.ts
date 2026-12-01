import './styles.css';
import { initAnalytics } from './analytics';
import { startApp } from './ui/app';

initAnalytics(import.meta.env.VITE_GOATCOUNTER_CODE);

const root = document.getElementById('app');
if (root) startApp(root);
