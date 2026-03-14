import React, { useState, useEffect, useCallback, useRef } from "react";
import { Play, Volume2 } from "lucide-react";
import { useTranslateWord } from "../helpers/useTranslateWord";
import { stopWords } from "../helpers/stopWords";
import { Spinner } from "./Spinner";
import styles from "./ReaderDisplay.module.css";

interface WordLookupResult {
  found: boolean;
  translation?: string;
  isStopWord: boolean;
  stopWordExplanation?: string;
}

interface ReaderDisplayProps {
  text: string;
  className?: string;
  lookupWord: (word: string) => WordLookupResult;
  addToDictionary: (word: string, translation: string) => void;
  isProcessing: boolean;
  /** When provided, shows a play-from-here button in tooltip */
  onPlayFromWord?: (charOffset: number) => void;
  /** When provided, shows a "pronounce" button in the tooltip */
  onPronounceWord?: (word: string) => void;
  /** When provided, words within this character range get a subtle playing highlight */
  playingChunkRange?: { start: number; end: number } | null;
}

interface TokenInfo {
  token: string;
  isWord: boolean;
  charOffset: number;
}

interface TooltipInfo {
  visible: boolean;
  x: number;
  y: number;
  /** The original (un-normalized) word as it appears in the text */
  displayWord: string;
  /** The normalized word used for dictionary lookups */
  normalizedWord: string;
  /** If we already had an instant result, store it here */
  instantResult: WordLookupResult | null;
  /** Character offset of the word in the original text */
  charOffset: number;
}

/** Split text into tokens with character offsets tracked */
function tokenizeWithOffsets(text: string): TokenInfo[] {
  const regex = /([a-zA-Z0-9À-ÿ]+(?:[-'][a-zA-Z0-9À-ÿ]+)*)/g;
  const result: TokenInfo[] = [];
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    // Non-word segment before this match
    if (match.index > lastIndex) {
      result.push({
        token: text.slice(lastIndex, match.index),
        isWord: false,
        charOffset: lastIndex,
      });
    }
    // Word segment
    result.push({
      token: match[0],
      isWord: true,
      charOffset: match.index,
    });
    lastIndex = match.index + match[0].length;
  }

  // Remaining non-word segment
  if (lastIndex < text.length) {
    result.push({
      token: text.slice(lastIndex),
      isWord: false,
      charOffset: lastIndex,
    });
  }

  return result;
}

export const ReaderDisplay: React.FC<ReaderDisplayProps> = ({
  text,
  className,
  lookupWord,
  addToDictionary,
  isProcessing,
  onPlayFromWord,
  onPronounceWord,
  playingChunkRange,
}) => {
  const translateMutation = useTranslateWord({
    onTranslated: (word, translation) => {
      addToDictionary(word, translation);
    },
  });

  const [tooltipInfo, setTooltipInfo] = useState<TooltipInfo | null>(null);

  const closeTooltip = useCallback(() => {
    setTooltipInfo(null);
    translateMutation.reset();
  }, [translateMutation]);

  useEffect(() => {
    window.addEventListener("scroll", closeTooltip, { passive: true });
    window.addEventListener("resize", closeTooltip, { passive: true });
    document.addEventListener("click", closeTooltip);

    return () => {
      window.removeEventListener("scroll", closeTooltip);
      window.removeEventListener("resize", closeTooltip);
      document.removeEventListener("click", closeTooltip);
    };
  }, [closeTooltip]);

  const handleWordClick = (
    e: React.MouseEvent<HTMLSpanElement>,
    tokenInfo: TokenInfo
  ) => {
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    const normalized = stopWords.normalizeWord(tokenInfo.token);
    const result = lookupWord(normalized);

    const newTooltip: TooltipInfo = {
      visible: true,
      x: rect.left + rect.width / 2,
      y: rect.top - 8,
      displayWord: tokenInfo.token,
      normalizedWord: normalized,
      instantResult: result.found ? result : null,
      charOffset: tokenInfo.charOffset,
    };

    setTooltipInfo(newTooltip);
    translateMutation.reset();

    // Only call the API if the word was not found in the dictionary
    if (!result.found) {
      translateMutation.mutate({ word: normalized, sentence: text });
    }
  };

  const handlePronounce = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (tooltipInfo && onPronounceWord) {
      onPronounceWord(tooltipInfo.normalizedWord);
    }
  };

  const handlePlayFromHere = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (tooltipInfo && onPlayFromWord) {
      onPlayFromWord(tooltipInfo.charOffset);
      closeTooltip();
    }
  };

  const isWordInPlayingRange = (charOffset: number, tokenLength: number): boolean => {
    if (!playingChunkRange) return false;
    const wordEnd = charOffset + tokenLength - 1;
    return charOffset <= playingChunkRange.end && wordEnd >= playingChunkRange.start;
  };

  const tokens = tokenizeWithOffsets(text);

  const renderTooltipContent = () => {
    if (!tooltipInfo) return null;

    const instant = tooltipInfo.instantResult;

    const actionButtons = (onPronounceWord || onPlayFromWord) ? (
      <div className={styles.tooltipActions}>
        {onPronounceWord && (
          <button
            className={styles.tooltipActionButton}
            onClick={handlePronounce}
            title="Pronounce word"
            type="button"
          >
            <Volume2 size={12} fill="currentColor" />
          </button>
        )}
        {onPlayFromWord && (
          <button
            className={styles.tooltipActionButton}
            onClick={handlePlayFromHere}
            title="Play from here"
            type="button"
          >
            <Play size={12} fill="currentColor" />
          </button>
        )}
      </div>
    ) : null;

    if (instant) {
      if (instant.isStopWord) {
        return (
          <div className={styles.tooltipInner}>
            <div className={styles.tooltipTextContent}>
              <span className={styles.tooltipWord}>{tooltipInfo.displayWord}</span>
              <span className={styles.hebrewText} dir="rtl">
                {instant.stopWordExplanation ?? tooltipInfo.normalizedWord}
              </span>
              <span className={styles.stopWordLabel}>מילה נפוצה</span>
            </div>
            {actionButtons}
          </div>
        );
      }
      return (
        <div className={styles.tooltipInner}>
          <div className={styles.tooltipTextContent}>
            <span className={styles.tooltipWord}>{tooltipInfo.displayWord}</span>
            <span className={styles.hebrewText} dir="rtl">
              {instant.translation}
            </span>
          </div>
          {actionButtons}
        </div>
      );
    }

    // No instant result — we triggered the mutation
    return (
      <div className={styles.tooltipInner}>
        <div className={styles.tooltipTextContent}>
          <span className={styles.tooltipWord}>{tooltipInfo.displayWord}</span>
          {translateMutation.isPending && <Spinner size="sm" />}
          {translateMutation.isError && (
            <span className={styles.errorText}>Translation failed</span>
          )}
          {translateMutation.isSuccess && (
            <span className={styles.hebrewText} dir="rtl">
              {translateMutation.data.translation}
            </span>
          )}
        </div>
        {actionButtons}
      </div>
    );
  };

  return (
    <div className={`${styles.displayArea} ${className ?? ""}`}>
      {isProcessing && (
        <div className={styles.processingBar}>
          <Spinner size="sm" />
          <span>Preparing translations…</span>
        </div>
      )}

      {tokens.map((tokenInfo, i) => {
        if (tokenInfo.isWord) {
          const isActive =
            tooltipInfo?.visible && tooltipInfo.displayWord === tokenInfo.token &&
            tooltipInfo.charOffset === tokenInfo.charOffset;
          const isPlaying = isWordInPlayingRange(tokenInfo.charOffset, tokenInfo.token.length);
          return (
            <span
              key={i}
              className={[
                styles.word,
                isActive ? styles.activeWord : "",
                isPlaying ? styles.playingWord : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={(e) => handleWordClick(e, tokenInfo)}
              title="Click to translate"
            >
              {tokenInfo.token}
            </span>
          );
        }
        return <React.Fragment key={i}>{tokenInfo.token}</React.Fragment>;
      })}

      {tooltipInfo?.visible && (
        <div
          className={styles.tooltip}
          style={{ left: tooltipInfo.x, top: tooltipInfo.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {renderTooltipContent()}
        </div>
      )}
    </div>
  );
};