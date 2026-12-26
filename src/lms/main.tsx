import { StrictMode } from 'react';import { createRoot } from 'react-dom/client';import { BrowserRouter } from 'react-router-dom';import App from './App';import './styles.css';
import '../theme/finish.css';
import './finish.css';
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter basename="/lms"><App/></BrowserRouter></StrictMode>);
