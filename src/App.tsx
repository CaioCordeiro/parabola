import { useState } from 'react';

function App() {
  const [notice, setNotice] = useState('');

  return (
    <main className="welcome">
      <div className="welcome__content">
        <p className="welcome__eyebrow">Música boa, roda animada</p>
        <h1>ParabóLá</h1>
        <p className="welcome__tagline">Sintonize a melodia. Cante só no “lá-lá-lá”.</p>
        <p className="welcome__description">
          Um jogo de adivinhação musical para reunir a galera e transformar qualquer
          encontro em festa.
        </p>
        <button
          className="welcome__button"
          onClick={() => setNotice('A configuração da partida chega na próxima etapa.')}
          type="button"
        >
          Começar a jogar
        </button>
        {notice && (
          <p aria-live="polite" className="welcome__notice" role="status">
            {notice}
          </p>
        )}
      </div>
      <div aria-hidden="true" className="welcome__signal">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </main>
  );
}

export default App;
