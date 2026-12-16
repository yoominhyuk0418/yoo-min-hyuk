import { useEffect, useRef, useState } from 'react';
import useCopyText from './useCopyText.js';

const emptyAccounts = { groom: [], bride: [] };
const sides = [['groom', '신랑 측'], ['bride', '신부 측']];

function AccountPicker({ side, label, accounts }) {
  const dialog = useRef(null);
  const { copied, copyText, reset } = useCopyText();
  const titleId = `${side}-account-title`;

  return (
    <div className="account-picker" data-side={side}>
      <button className="show-accounts" type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        {label} 계좌번호 보기
      </button>
      <dialog ref={dialog} className="account-dialog" aria-labelledby={titleId} closedby="any" onClose={reset}>
        <h3 id={titleId}>{label} 계좌번호</h3>
        <button type="button" className="dismiss" aria-label="팝업 닫기" onClick={() => dialog.current.close()}>×</button>
        <div className="account-list">
          {accounts?.length ? accounts.map(({ role, holder, bank, number }) => (
            <div className="account" key={`${bank}-${number}`}>
              <div>
                {role && <span className="account-role">{role} </span>}{holder}
                <div className="account-number">{bank} <span>{number}</span></div>
              </div>
              <button
                type="button"
                aria-label={`${holder} 계좌번호 복사`}
                onClick={() => copyText(number)}
              >
                <span role="status">{copied === number ? '복사 완료' : '복사하기'}</span>
              </button>
            </div>
          )) : <p>계좌 정보는 추후 안내해 드리겠습니다.</p>}
        </div>
        <button type="button" className="close-accounts" onClick={() => dialog.current.close()}>닫기</button>
      </dialog>
    </div>
  );
}

export default function GiftAccounts({ preview, message }) {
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
    <section id="gifts" className="gift" aria-labelledby="gift-title">
      <span className="envelope" aria-hidden="true" />
      <div className="kicker" aria-hidden="true">With love</div>
      <h2 id="gift-title">마음 전하실 곳</h2>
      <p className="copy">{message}</p>
      {visibleSides.map(([side, label]) => (
        <AccountPicker key={side} side={side} label={label} accounts={accounts[side]} />
      ))}
    </section>
  );
}
