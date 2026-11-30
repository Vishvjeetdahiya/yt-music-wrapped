import React from 'react';
import ReactDOM from 'react-dom/client';
import '../../styles/tokens.css';
import { DataProvider } from '../../data/dataProvider';
import { PopupView } from '../../features/popup/PopupView';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DataProvider>
      <PopupView />
    </DataProvider>
  </React.StrictMode>,
);
