import { useState, useEffect } from 'react';

const MESSAGES = [
  'Processando PDF...',
  'Extraindo suas informações...',
  'Isso pode levar alguns segundos...',
  'Analisando o documento...',
  'Identificando suas experiências...',
  'Mapeando habilidades e competências...',
  'Organizando os dados do currículo...',
  'Quase pronto...',
];

export function useRotatingMessage(active: boolean, interval = 4500) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!active) {
      setIndex(0);
      setVisible(true);
      return;
    }
    const timer = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex(i => (i + 1) % MESSAGES.length);
        setVisible(true);
      }, 300);
    }, interval);
    return () => clearInterval(timer);
  }, [active, interval]);

  return { message: MESSAGES[index], visible };
}
