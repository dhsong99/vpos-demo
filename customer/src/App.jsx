import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Home, CreditCard, Gift, User, Scan, MapPin, ShoppingBag, Fingerprint, CheckCircle2, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const socket = io('http://localhost:4000');

function App() {
  const [tab, setTab] = useState('HOME'); // HOME, CARD, BENEFITS, MY
  const [screen, setScreen] = useState('IDLE'); // IDLE, SCANNING, CONNECTED, ORDER, KAKAOPAY, DONE
  const [store, setStore] = useState(null);
  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    socket.on('ble-connection-success', (data) => {
      setStore(data.store);
      setScreen('CONNECTED');
    });

    socket.on('receive-order', (orderData) => {
      setOrder(orderData);
      setScreen('ORDER');
    });

    socket.on('offline-payment-notification', (data) => {
      setReceipt(data);
      setScreen('DONE');
    });

    return () => {
      socket.off('ble-connection-success');
      socket.off('receive-order');
      socket.off('offline-payment-notification');
    };
  }, []);

  const handleStartScan = (userIds) => {
    setScreen('SCANNING');
    setTimeout(() => {
      socket.emit('customer-scan', userIds);
    }, 3000);
  };

  const handleProceedToPay = () => {
    setScreen('KAKAOPAY');
  };

  const handleFingerprintPay = () => {
    setTimeout(() => {
      const finalReceipt = {
        product: order.product,
        amount: order.product.price,
        paymentMethod: '카카오페이',
        points: Math.floor(order.product.price * 0.1),
        date: new Date().toLocaleString()
      };
      setReceipt(finalReceipt);
      setScreen('DONE');
      socket.emit('customer-payment-complete', finalReceipt);
    }, 2000);
  };

  const reset = () => {
    setTab('HOME');
    setScreen('IDLE');
    setOrder(null);
    setReceipt(null);
  };

  const HomeScreen = () => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="content">
      <header style={{ padding: '0 0 2rem 0' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>안녕하세요!</h1>
          <p style={{ color: 'var(--text-muted)' }}>김준호 님 👋</p>
        </div>
      </header>
      <div className="card-gold" style={{ marginBottom: '2rem' }}>
        <p style={{ fontSize: '0.875rem', opacity: 0.8, marginBottom: '0.5rem' }}>VIP MEMBER ⭐</p>
        <h2 style={{ fontSize: '2rem', marginBottom: '2rem' }}>125,000 P</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <p style={{ fontSize: '0.75rem', opacity: 0.7 }}>현대백화점 멤버십</p>
            <p style={{ fontWeight: 600 }}>HD2023091234</p>
          </div>
          <div style={{ background: 'white', padding: '0.5rem', borderRadius: '0.5rem' }}>
            <div style={{ width: '60px', height: '30px', background: 'repeating-linear-gradient(90deg, #000, #000 2px, #fff 2px, #fff 4px)' }}></div>
          </div>
        </div>
      </div>
      <h3 style={{ marginBottom: '1rem' }}>오늘의 혜택</h3>
      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem', borderLeft: '4px solid var(--primary)' }}>
        <p>👟 스포츠 브랜드 10% 추가 할인</p>
      </div>
      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem', borderLeft: '4px solid var(--primary)' }}>
        <p>☕ VIP 라운지 금일 무료 이용 가능</p>
      </div>
    </motion.div>
  );

  const CardTab = () => (
    <div className="content">
      {screen === 'IDLE' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', marginTop: '4rem' }}>
          <div className="card-gold" style={{ width: '280px', height: '180px', margin: '0 auto 3rem', transform: 'rotate(-5deg)' }}></div>
          <h2>멤버십 결제</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '3rem' }}>매장 VPOS 근처에서<br />자동으로 연결됩니다</p>
          <button className="btn btn-primary" onClick={() => handleStartScan('HD2023091234')} style={{ marginBottom: '0.5rem' }}>1명으로 시작하기 (김준호)</button>
          <button className="btn btn-outline" onClick={() => handleStartScan(['HD2023091234', 'HD2023091235'])} style={{ marginBottom: '0.5rem' }}>2명 시작하기 (김준호 + 이영희)</button>
          <button className="btn btn-outline" onClick={() => handleStartScan(['HD2023091235', 'HD2023091236'])}>2명 시작하기 (이영희 + 박철수)</button>
        </motion.div>
      )}
      {screen === 'SCANNING' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', marginTop: '4rem' }}>
          <div style={{ position: 'relative', width: '200px', height: '200px', margin: '0 auto 2rem', border: '2px solid var(--primary)', borderRadius: '1rem', overflow: 'hidden' }}>
            <div className="scan-animation"></div>
            <Scan size={48} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0.3 }} />
          </div>
          <h2>주변 매장 검색 중...</h2>
          <p style={{ color: 'var(--text-muted)' }}>블루투스 기기를 찾고 있습니다</p>
        </motion.div>
      )}
      {screen === 'CONNECTED' && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} style={{ textAlign: 'center' }}>
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', padding: '1rem', borderRadius: '1rem', marginBottom: '2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={20} /> 매장 연결 완료
          </div>
          <div className="glass-panel" style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ background: 'var(--primary)', padding: '0.75rem', borderRadius: '0.75rem' }}>
                <MapPin color="white" />
              </div>
              <div>
                <h3 style={{ fontSize: '1.125rem' }}>{store?.name}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{store?.location}</p>
              </div>
            </div>
            <p style={{ fontSize: '0.875rem' }}>담당 직원: {store?.staff}</p>
          </div>
          <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>
            <div className="loader" style={{ marginBottom: '1rem' }}></div>
            <p>직원이 혜택을 안내해드릴 예정입니다.<br />잠시만 기다려주세요.</p>
          </div>
        </motion.div>
      )}
      {screen === 'ORDER' && (
        <motion.div initial={{ y: 100 }} animate={{ y: 0 }} className="glass-panel" style={{ margin: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', marginBottom: '1.5rem' }}>
            <Bell size={20} /> <span style={{ fontWeight: 700 }}>새 주문이 도착했습니다</span>
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ marginBottom: '1rem' }}>📦 주문 상품</h3>
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
              <div style={{ width: '80px', height: '80px', background: '#333', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShoppingBag opacity={0.5} />
              </div>
              <div>
                <p style={{ fontWeight: 600 }}>{order?.product.name}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>사이즈: {order?.product.size} / 색상: {order?.product.color}</p>
                <p style={{ fontWeight: 700, marginTop: '0.5rem' }}>{order?.product.price.toLocaleString()}원</p>
              </div>
            </div>
            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '1rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span>상품 금액</span>
                <span>{order?.product.price.toLocaleString()}원</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', color: 'var(--primary)' }}>
                <span>카카오페이 혜택</span>
                <span>+{(order?.product.price * 0.1).toLocaleString()}P 적립</span>
              </div>
              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.25rem' }}>
                <span>총 결제액</span>
                <span>{order?.product.price.toLocaleString()}원</span>
              </div>
            </div>
          </div>
          <button className="btn btn-kakao" onClick={handleProceedToPay}>카카오페이로 결제하기</button>
          <button className="btn" style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }} onClick={() => setScreen('CONNECTED')}>취소</button>
        </motion.div>
      )}
      {screen === 'KAKAOPAY' && (
        <motion.div initial={{ scale: 1.1, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ background: '#fff', color: '#000', margin: '-1.5rem', height: 'calc(100% + 3rem)', padding: '2rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '3rem' }}>
            <div style={{ background: '#fee500', padding: '0.25rem 0.5rem', borderRadius: '0.25rem', fontWeight: 900, fontSize: '0.75rem' }}>pay</div>
            <span style={{ fontWeight: 700 }}>카카오페이</span>
          </div>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <p style={{ color: '#666', marginBottom: '0.5rem' }}>현대백화점 압구정점</p>
            <h2 style={{ fontSize: '2rem', marginBottom: '4rem' }}>{order?.product.price.toLocaleString()}원</h2>
            <div style={{ background: '#f4f4f4', padding: '1.5rem', borderRadius: '1rem', textAlign: 'left', marginBottom: '4rem' }}>
              <p style={{ fontSize: '0.875rem', color: '#666', marginBottom: '0.5rem' }}>결제 수단</p>
              <p style={{ fontWeight: 600 }}>신한카드 (1234) <span style={{ float: 'right', color: '#007bff' }}>변경</span></p>
            </div>
            <div onClick={handleFingerprintPay} style={{ cursor: 'pointer', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '80px', height: '80px', border: '2px solid #ddd', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Fingerprint size={40} color="#007bff" />
              </div>
              <p style={{ fontWeight: 600 }}>지문 인증으로 결제</p>
            </div>
          </div>
        </motion.div>
      )}
      {screen === 'DONE' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center' }}>
          <div style={{ background: 'var(--success)', width: '80px', height: '80px', borderRadius: '50%', margin: '2rem auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
            <CheckCircle2 size={40} />
          </div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>결제 완료!</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>감사합니다. 즐거운 쇼핑 되세요.</p>
          <div className="glass-panel" style={{ textAlign: 'left' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>구매 내역</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span>{receipt?.product?.name}</span>
              <span>{receipt?.amount?.toLocaleString()}원</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--glass-border)', paddingTop: '0.5rem', marginTop: '0.5rem', color: 'var(--primary)' }}>
              <span>적립 포인트</span>
              <span>+{receipt?.points?.toLocaleString()} P</span>
            </div>
          </div>
          <button className="btn btn-primary" onClick={reset}>홈으로 돌아가기</button>
        </motion.div>
      )}
    </div>
  );

  return (
    <div className="app-container">
      {tab === 'HOME' && <HomeScreen />}
      {tab === 'CARD' && <CardTab />}
      <div className="nav-bar">
        <div className={`nav-item ${tab === 'HOME' ? 'active' : ''}`} onClick={() => setTab('HOME')}>
          <Home size={24} /> <span>홈</span>
        </div>
        <div className={`nav-item ${tab === 'CARD' ? 'active' : ''}`} onClick={() => { setTab('CARD'); if (screen === 'DONE') reset(); }}>
          <CreditCard size={24} /> <span>카드</span>
        </div>
        <div className={`nav-item`}><Gift size={24} /> <span>혜택</span></div>
        <div className={`nav-item`}><User size={24} /> <span>MY</span></div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `.loader { border: 3px solid rgba(255,255,255,0.1); border-top: 3px solid var(--primary); border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto; } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }} />
    </div>
  );
}

export default App;
