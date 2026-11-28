import { Route, Routes } from 'react-router-dom';
import Navigation from './components/Navigation';
import CataloguePage from './pages/CataloguePage';
import OrderDetailPage from './pages/OrderDetailPage';
import OrdersPage from './pages/OrdersPage';
import './App.css';

function App() {
  return (
    <div className="app">
      <header>
        <h1>Commerce Order Console</h1>
        <p className="subtitle">Create, track, and fulfil orders in one place.</p>
      </header>
      <Navigation />
      <main>
        <Routes>
          <Route path="/" element={<CataloguePage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
