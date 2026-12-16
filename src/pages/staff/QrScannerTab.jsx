import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, Camera, CameraOff, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import StatusBadge from '../../components/common/StatusBadge';
import { Card, CardBody, CardHeader } from '../../components/common/Card';
import api, { getErrorMessage } from '../../services/api';

export default function QrScannerTab({ onOrderCollected }) {
  const scannerRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifiedOrder, setVerifiedOrder] = useState(null);
  const [scanError, setScanError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (_e) {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const verifyPayload = async ({ qrToken, orderNumber, previewOnly = true }) => {
    setLoading(true);
    setScanError('');
    setSuccessMsg('');
    try {
      const res = await api.post('/orders/scan', {
        qrToken,
        orderNumber,
        previewOnly,
      });
      setVerifiedOrder(res.data.data);
      if (!previewOnly) {
        setSuccessMsg(res.data.message);
        onOrderCollected?.();
      }
    } catch (err) {
      setVerifiedOrder(null);
      setScanError(getErrorMessage(err, 'Invalid or already collected QR code.'));
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setScanError('');
    setSuccessMsg('');
    try {
      const qr = new Html5Qrcode('jit-qr-reader');
      scannerRef.current = qr;
      setCameraActive(true);
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopCamera();
          await verifyPayload({ qrToken: decodedText, previewOnly: true });
        },
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      setScanError(
        'Camera unavailable or permission denied. Use the Manual Order Number fallback below.'
      );
    }
  };

  const handleManualLookup = async (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await verifyPayload({ orderNumber: manualInput.trim(), previewOnly: true });
  };

  const handleConfirmHandover = async () => {
    if (!verifiedOrder) return;
    await verifyPayload({
      qrToken: verifiedOrder.qrToken || undefined,
      orderNumber: verifiedOrder.qrToken ? undefined : verifiedOrder.orderNumber,
      previewOnly: false,
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-6">
        <CardHeader className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">QR Code Scanner</h2>
            <p className="text-xs text-slate-500">
              Scan student pickup QR or enter Order # manually
            </p>
          </div>
          {!cameraActive ? (
            <Button size="sm" onClick={startCamera}>
              <Camera className="h-4 w-4" />
              Start Camera
            </Button>
          ) : (
            <Button size="sm" variant="danger" onClick={stopCamera}>
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </Button>
          )}
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-900/5 min-h-[240px] flex items-center justify-center">
            <div id="jit-qr-reader" className="w-full" />
            {!cameraActive && (
              <div className="p-6 text-center text-slate-500">
                <QrCode className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-2 text-xs font-semibold">
                  Click &quot;Start Camera&quot; to scan student QR code
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleManualLookup} className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Manual Fallback — Order Number
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. JIT-2001"
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <Button type="submit" loading={loading}>
                Lookup
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card className="lg:col-span-6">
        <CardHeader>
          <h2 className="text-base font-bold text-slate-900">Verification Result</h2>
          <p className="text-xs text-slate-500">
            Single-use validation against server payment &amp; status
          </p>
        </CardHeader>
        <CardBody className="space-y-4">
          {scanError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">Verification Rejected</p>
                <p className="text-xs mt-0.5">{scanError}</p>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Handover Complete</p>
                <p className="text-xs mt-0.5">{successMsg}</p>
              </div>
            </div>
          )}

          {verifiedOrder ? (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-lg font-bold text-slate-900">
                    {verifiedOrder.orderNumber}
                  </span>
                  <p className="text-xs text-slate-500">
                    {verifiedOrder.student?.name} ({verifiedOrder.student?.collegeId})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="emerald">Paid</Badge>
                  <StatusBadge status={verifiedOrder.status} />
                </div>
              </div>

              <ul className="divide-y divide-slate-100 text-sm">
                {verifiedOrder.items?.map((it) => (
                  <li key={it.id} className="flex justify-between py-2">
                    <span className="font-medium text-slate-800">{it.itemNameSnapshot}</span>
                    <span className="font-mono font-bold">×{it.quantity}</span>
                  </li>
                ))}
              </ul>

              {verifiedOrder.note && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Kitchen Note: {verifiedOrder.note}
                </p>
              )}

              {verifiedOrder.status !== 'Collected' && (
                <Button
                  variant="success"
                  size="lg"
                  className="w-full"
                  loading={loading}
                  onClick={handleConfirmHandover}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Handover &amp; Mark Collected
                </Button>
              )}
            </div>
          ) : (
            !scanError && (
              <p className="py-12 text-center text-xs text-slate-500">
                Scan a QR code or enter an order number to inspect payment status and items before handing over food.
              </p>
            )
          )}
        </CardBody>
      </Card>
    </div>
  );
}
