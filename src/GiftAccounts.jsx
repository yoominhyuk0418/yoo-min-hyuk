import { useEffect, useState } from 'react';

const emptyAccounts = { groom: [], bride: [] };
const sides = [['groom', '신랑 측'], ['bride', '신부 측']];

export default function GiftAccounts({ preview, message, copyText }) {
  const [accounts, setAccounts] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    fetch(`${import.meta.env.BASE_URL}gift-accounts.json`, { signal: request.signal })
      .then((response) => response.ok ? response.json() : emptyAccounts)
      .then((data) => {
        if (!request.signal.aborted) setAccounts(data ?? emptyAccounts);
      })
      .catch(() => {
        if (!request.signal.aborted) setAccounts(emptyAccounts);
      });
    return () => request.abort();
  }, []);

  if (!accounts) return null;
  const visibleSides = sides.filter(([side]) => preview || accounts[side]?.length);
  if (!visibleSides.length) return null;

  return (
    <section className="gifts shell" data-gifts="" aria-labelledby="gift-title">
      <h2 id="gift-title" className="section-title">마음 전하실 곳</h2>
      <p>{message}</p>
      <div className="gift-accounts" data-gift-accounts="">
        {visibleSides.map(([side, label]) => (
          <details className="gift-account" key={side}>
            <summary>{label}</summary>
            {accounts[side]?.length ? accounts[side].map(({ role, holder, bank, number }) => (
              <div className="gift-account-entry" key={`${bank}-${number}`}>
                <p>
                  <strong>{role ? `${role} ${holder}` : holder}</strong>
                  <span>{bank} {number}</span>
                </p>
                <button
                  className="button"
                  type="button"
                  aria-label={`${holder} 계좌번호 복사`}
                  onClick={() => copyText(number, '계좌번호를 복사했습니다.')}
                >
                  복사
                </button>
              </div>
            )) : <p>계좌 정보는 추후 안내해 드리겠습니다.</p>}
          </details>
        ))}
      </div>
    </section>
  );
}
