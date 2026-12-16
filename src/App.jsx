import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { CartProvider } from './context/CartContext';
import AppRouter from './routes/AppRouter';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <CartProvider>
            <AppRouter />
          </CartProvider>
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
