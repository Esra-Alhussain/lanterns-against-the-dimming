import lanternMakerSource from '../../android/LanternMaker.kt?raw';
import { CornerButton } from '../components/CornerButton';
import { DarknessMeter } from '../components/DarknessMeter';
import { Ember } from '../components/Ember';
import { PhoneMockup } from '../components/PhoneMockup';
import { SceneFrame } from '../components/SceneFrame';
import { Spellbook } from '../components/Spellbook';
import { endingCode } from '../spellbook/generate';
import { darknessOf } from '../state/gameState';
import { useGame } from '../state/GameContext';
import { ANDROID_PROJECT_URL, ENDING_TEXT } from './endingText';
import './ending.css';

// The code shown in the book is read from the real Android file, so the two cannot differ.
const CODE = endingCode(lanternMakerSource);
const CAPTIONS = CODE.highlights.map((h) => ({ note: h.caption, code: CODE.lines[h.line].text.trim() }));

export function Ending() {
  const { state, dispatch } = useGame();

  return (
    <SceneFrame
      background="end-city-lit"
      dark={false}
      hand={false}
      corner={
        <>
          <CornerButton onClick={() => dispatch({ type: 'goto', scene: 'hallway' })}>
            Back to the hallway
          </CornerButton>
          <DarknessMeter percent={darknessOf(state)} />
          <Ember x={8} y={82} />
        </>
      }
    >
      <div className="ending">
        <h1 className="ending__title">{ENDING_TEXT.title}</h1>
        <div className="ending__stage">
          <div className="ending__phone">
            <PhoneMockup />
          </div>
          <div className="ending__book">
            <Spellbook lines={CODE.lines} captions={CAPTIONS} fit />
          </div>
        </div>
        <div className="ending__footer">
          <a className="android-link" href={ANDROID_PROJECT_URL} target="_blank" rel="noopener noreferrer">
            {ENDING_TEXT.androidButton}
          </a>
          <p className="ending__closing">{ENDING_TEXT.closing}</p>
        </div>
      </div>
    </SceneFrame>
  );
}
