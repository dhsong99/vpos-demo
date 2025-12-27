import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Package, User, CreditCard, CheckCircle, Wifi, Settings, History, Info, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const socket = io('http://localhost:4000');

function App() {
  const [screen, setScreen] = useState('MAIN'); // MAIN, SCANNED, MEMBERSHIP, BENEFITS, PAYMENT_A, PAYMENT_B, DONE
  const [product, setProduct] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [pendingCustomers, setPendingCustomers] = useState([]);
  const [store, setStore] = useState({ name: "현대백화점 압구정점", location: "6F 나이키", staff: "한아름 (224456)" });

  useEffect(() => {
    socket.on('product-info', (info) => {
      setProduct(info);
      setScreen('SCANNED');
    });

    socket.on('ble-connection-success', (data) => {
      setCustomer(data.user);
      setStore(data.store);
      // Removed: setPendingCustomers([]); // Don't clear here, let the server manage the list
      setScreen('MEMBERSHIP');

      setTimeout(() => {
        setScreen('BENEFITS');
      }, 2000);
    });

    socket.on('vpos-auto-select', (data) => {
      // Auto-select: skip to MEMBERSHIP directly
      setCustomer(data.user);
      setStore(data.store);
      setScreen('MEMBERSHIP');

      setTimeout(() => {
        setScreen('BENEFITS');
      }, 2000);
    });

    socket.on('pending-customers-update', (customers) => {
      setPendingCustomers(customers);
    });

    socket.on('payment-status-update', (data) => {
      if (data.status === 'COMPLETE') {
        setScreen('DONE');
      }
    });

    return () => {
      socket.off('product-info');
      socket.off('ble-connection-success');
      socket.off('vpos-auto-select');
      socket.off('payment-status-update');
      socket.off('pending-customers-update');
    };
  }, []);

  const handleScanSimulation = () => {
    socket.emit('vpos-scan', 'ALPHAF03');
  };

  const handleSelectCustomer = (userId) => {
    socket.emit('vpos-select-customer', userId);
  };

  const handleAppPaymentSelection = () => {
    setScreen('PAYMENT_B');
    socket.emit('vpos-request-app-payment', {
      orderId: "ORD-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
      product,
      customer
    });
  };

  const handleOfflinePaymentSelection = () => {
    setScreen('PAYMENT_A');
  };

  const handleOfflinePaymentComplete = () => {
    const receipt = {
      orderId: "ORD-OFF-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
      product,
      paymentMethod: '현대백화점 카드',
      amount: product.price * 0.9,
      points: Math.floor(product.price * 0.9 * 0.01),
      userId: customer.id // Add userId for server cleanup
    };
    socket.emit('vpos-offline-payment-complete', receipt);
    setScreen('DONE');
  };

  const reset = () => {
    setScreen('MAIN');
    setProduct(null);
    setCustomer(null);
  };

  const MainScreen = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="content">
      <div className="glass-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ background: 'rgba(37, 99, 235, 0.1)', padding: '2rem', borderRadius: '50%', marginBottom: '2rem' }}>
          <Package size={64} color="#2563eb" />
        </div>
        <h2>상품 대기 중</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>POS 기기에서 바코드를 스캔하여<br />거래를 시작하세요</p>
        <button className="btn btn-primary" onClick={handleScanSimulation}>
          바코드 스캔 시뮬레이션
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)', fontSize: '0.875rem' }}>
        <Wifi size={16} /> 📡 BLE 활성화됨 / 고객 연결 대기 중
      </div>
    </motion.div>
  );

  const ScannedScreen = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="content">
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <span className="badge badge-blue">상품 정보 수신됨</span>
          <span style={{ color: 'var(--text-muted)' }}>{product?.style}</span>
        </div>
        <h2 style={{ marginBottom: '0.5rem' }}>{product?.name}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>사이즈: {product?.size} / 색상: {product?.color}</p>
        <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)' }}>
          {product?.price.toLocaleString()}원
        </div>
      </div>

      <div className="customer-selection" style={{ marginTop: '1rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>결제 대기 고객 ({pendingCustomers.length})</h3>
        {pendingCustomers.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', background: 'rgba(37, 99, 235, 0.05)' }}>
            <User size={32} style={{ marginBottom: '1rem', opacity: 0.5 }} />
            <p>고객 정보 대기 중...</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
              "앱의 카드 탭을 선택해주세요" 라고 안내하세요
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {pendingCustomers.map(cust => (
              <motion.div
                key={cust.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelectCustomer(cust.id)}
                className="glass-card"
                style={{ cursor: 'pointer', border: '1px solid rgba(37, 99, 235, 0.2)', transition: 'all 0.2s' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{cust.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{cust.level} | {cust.id}</div>
                  </div>
                  <CheckCircle size={20} color="var(--primary)" />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <button className="btn btn-outline" style={{ marginTop: '1rem' }} onClick={reset}>취소</button>
    </motion.div>
  );

  const MembershipScreen = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="content">
      <div className="glass-card" style={{ border: '2px solid var(--success)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)', marginBottom: '1rem' }}>
          <CheckCircle size={20} /> <span style={{ fontWeight: '700' }}>고객 정보 확인 완료</span>
        </div>
        <h3>{customer?.name} 고객님</h3>
        <p style={{ color: 'var(--text-muted)' }}>{customer?.level} / {customer?.id}</p>
        <p style={{ marginTop: '0.5rem' }}>보유 포인트: {customer?.points.toLocaleString()}P</p>
      </div>
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <div className="loader" style={{ marginBottom: '1rem' }}></div>
        <p>혜택 조회 중...</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>서버에서 최적 혜택을 계산하고 있습니다</p>
      </div>
    </motion.div>
  );

  const BenefitsScreen = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="content">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <button className="btn btn-outline" style={{ padding: '0.5rem', width: 'auto' }} onClick={() => setScreen('SCANNED')}>← 이전</button>
        <h2 style={{ marginBottom: 0 }}>혜택 안내</h2>
      </div>
      <div className="glass-card" style={{ background: 'rgba(37, 99, 235, 0.1)', border: '1px solid var(--primary)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <span style={{ fontWeight: 600 }}>⭐ 추천 1: 현대백화점 카드</span>
          <span style={{ color: 'var(--success)', fontWeight: 700 }}>10% 할인</span>
        </div>
        <div style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '0.5rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
            <span>상품 금액</span>
            <span>{product?.price.toLocaleString()}원</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', color: 'var(--warning)' }}>
            <span>VIP 할인</span>
            <span>-{(product?.price * 0.1).toLocaleString()}원</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.25rem' }}>
            <span>최종 결제액</span>
            <span>{(product?.price * 0.9).toLocaleString()}원</span>
          </div>
        </div>
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleOfflinePaymentSelection}>
          오프라인 카드 결제 진행
        </button>
      </div>
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <span style={{ fontWeight: 600 }}>추천 2: 앱 결제 (카카오페이)</span>
          <span style={{ color: 'var(--primary)', fontWeight: 700 }}>10% 적립</span>
        </div>
        <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleAppPaymentSelection}>
          <Smartphone size={20} /> 앱으로 결제 요청 전송
        </button>
      </div>
    </motion.div>
  );

  const PaymentAScreen = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="content" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <button className="btn btn-outline" style={{ padding: '0.5rem', width: 'auto' }} onClick={() => setScreen('BENEFITS')}>← 이전</button>
        <h2 style={{ marginBottom: 0 }}>오프라인 카드 결제</h2>
      </div>
      <div className="glass-card">
        <div style={{ marginBottom: '2rem' }}>
          <CreditCard size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <p>카드를 단말기에 넣어주세요</p>
        </div>
        <div style={{ textAlign: 'left', background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>결제 금액</span>
            <span style={{ fontWeight: 700 }}>{(product?.price * 0.9).toLocaleString()}원</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>현대백화점 카드 전용 혜택 적용됨</p>
        </div>
      </div>
      <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleOfflinePaymentComplete}>
        시뮬레이션: 카드 삽입 완료
      </button>
    </motion.div>
  );

  const PaymentBScreen = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="content" style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <button className="btn btn-outline" style={{ padding: '0.5rem', width: 'auto' }} onClick={() => setScreen('BENEFITS')}>← 이전</button>
        <h2 style={{ marginBottom: 0 }}>앱 결제 대기 중</h2>
      </div>
      <div className="glass-card">
        <Smartphone size={64} style={{ marginBottom: '1rem', color: 'var(--primary)' }} />
        <p style={{ marginBottom: '1rem' }}>고객 앱으로 주문 정보가<br />전송되었습니다</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <div className="dot"></div>
          <div className="dot" style={{ animationDelay: '0.2s' }}></div>
          <div className="dot" style={{ animationDelay: '0.4s' }}></div>
        </div>
      </div>
      <p style={{ color: 'var(--text-muted)' }}>고객이 앱에서 결제 중입니다...</p>
      <button className="btn btn-outline" style={{ marginTop: '2rem' }} onClick={() => setScreen('BENEFITS')}>취소하고 다시 진행</button>
    </motion.div>
  );

  const DoneScreen = () => (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="content" style={{ textAlign: 'center' }}>
      <div className="glass-card" style={{ border: '2px solid var(--success)', background: 'rgba(34, 197, 94, 0.05)' }}>
        <div style={{ background: 'var(--success)', color: 'white', width: '64px', height: '64px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
          <CheckCircle size={32} />
        </div>
        <h2 style={{ color: 'var(--success)' }}>결제 완료</h2>
        <div style={{ textAlign: 'left', borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>상품</span>
            <span>{product?.name}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span>결제 금액</span>
            <span style={{ fontWeight: 700 }}>{(screen === 'DONE' ? (product?.price * 0.9) : product?.price).toLocaleString()}원</span>
          </div>
          <p style={{ color: 'var(--success)', fontSize: '0.875rem', marginTop: '1rem', textAlign: 'center' }}>
            ✓ 전자 영수증이 고객 앱으로 전송되었습니다
          </p>
        </div>
      </div>
      <button className="btn btn-primary" style={{ width: '100%' }} onClick={reset}>다음 거래 선택</button>
    </motion.div>
  );

  return (
    <div className="vpos-container">
      <header>
        <div className="logo">HYUNDAI VPOS</div>
        <div className="staff-info">
          <strong>{store.location}</strong>
          <span>{store.staff}</span>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {screen === 'MAIN' && <MainScreen key="main" />}
        {screen === 'SCANNED' && <ScannedScreen key="scanned" />}
        {screen === 'MEMBERSHIP' && <MembershipScreen key="membership" />}
        {screen === 'BENEFITS' && <BenefitsScreen key="benefits" />}
        {screen === 'PAYMENT_A' && <PaymentAScreen key="pay_a" />}
        {screen === 'PAYMENT_B' && <PaymentBScreen key="pay_b" />}
        {screen === 'DONE' && <DoneScreen key="done" />}
      </AnimatePresence>

      <footer>
        <button className="btn btn-outline" style={{ padding: '0.5rem' }}><Settings size={20} /></button>
        <button className="btn btn-outline" style={{ padding: '0.5rem' }}><History size={20} /></button>
        <div style={{ flex: 1 }}></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <Info size={14} /> 시스템 정상 작동 중
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{
        __html: `
        .loader {
          border: 3px solid rgba(255,255,255,0.1);
          border-top: 3px solid var(--primary);
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
          margin: 0 auto;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        
        .dot {
          width: 8px;
          height: 8px;
          background: var(--primary);
          border-radius: 50%;
          animation: bounce 1.4s infinite ease-in-out both;
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1.0); }
        }
      `}} />
    </div>
  );
}

export default App;
