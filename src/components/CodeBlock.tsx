import { Check, Copy, Info } from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { triggerHaptic } from '@/services/haptics';
import { useAppTheme } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';
import { scaleFont } from '@/theme/typography';

export type CodeLang = 'jcl' | 'cobol' | 'sql' | 'rexx' | 'json' | 'cmd';

export interface LineAnnotation {
  line: number; // 1-indexed
  text: string;
}

interface Token {
  text: string;
  color: string;
  bold?: boolean;
}

const COLORS = {
  plain: '#E2E8F0',
  comment: '#64748B',
  keyword: '#60A5FA',
  verb: '#A78BFA',
  string: '#FBBF24',
  number: '#34D399',
  jclPrefix: '#38BDF8',
  codeErr: '#FB7185',
  key: '#7DD3FC',
};

const KEYWORDS: Record<CodeLang, Set<string>> = {
  jcl: new Set([
    'JOB', 'EXEC', 'DD', 'PROC', 'PEND', 'IF', 'THEN', 'ELSE', 'ENDIF', 'JCLLIB',
    'PGM', 'DSN', 'DSNAME', 'DISP', 'NEW', 'OLD', 'SHR', 'MOD', 'CATLG', 'DELETE',
    'KEEP', 'PASS', 'UNCATLG', 'SPACE', 'CYL', 'TRK', 'RLSE', 'DCB', 'RECFM',
    'LRECL', 'BLKSIZE', 'DSNTYPE', 'LIBRARY', 'LARGE', 'VOL', 'UNIT', 'CLASS',
    'MSGCLASS', 'MSGLEVEL', 'NOTIFY', 'TIME', 'REGION', 'COND', 'PARM', 'PARMDD',
    'SYSOUT', 'DUMMY', 'DATA', 'STEPLIB', 'JOBLIB', 'SORT', 'FIELDS', 'INCLUDE',
    'OMIT', 'INREC', 'OUTREC', 'OUTFIL', 'SUM', 'JOINKEYS', 'REFORMAT', 'DEFINE',
    'CLUSTER', 'REPRO', 'LISTCAT', 'VERIFY', 'LIMIT', 'SCRATCH', 'NOEMPTY',
    'FREESPACE', 'SHAREOPTIONS', 'KEYS', 'RECORDSIZE', 'CISZ', 'TYPRUN', 'SCAN',
    'RESTART', 'ORDER', 'OPTION', 'COPY', 'COUNT', 'EMPTY', 'RC4', 'UNPAIRED',
    'INDEXED', 'NAME', 'INFILE', 'OUTDATASET', 'SELECT', 'EXCLUDE', 'MEMBER',
    'INDD', 'OUTDD', 'GENERATE', 'MAXFLDS', 'MAXLITS', 'RECORD', 'FIELD',
    'COMPARE', 'TYPORG', 'PRINT', 'PUNCH', 'MAXGPS', 'LISTPDS', 'LISTVTOC',
    'LISTCTLG', 'SCRATCH', 'RENAME', 'UNCATLG', 'ALTER', 'NEWNAME', 'PURGE',
    'NOSCRATCH', 'LASTCC', 'MAXCC', 'BLDINDEX', 'EXPORT', 'IMPORT', 'MERGE',
    'OVERLAY', 'BUILD', 'PARSE', 'IFTHEN', 'WHEN', 'INIT', 'GROUP', 'HEADER1',
    'TRAILER1', 'DUMP', 'RESTORE', 'COMPRESS', 'TOL', 'ENQF', 'RENAMEU',
    'COPYGRP', 'COPYGROUP', 'IKJEFT01', 'IKJEFT1A', 'IKJEFT1B', 'IRXJCL',
    'BPXBATCH', 'XPED', 'DDIO',
  ]),
  cobol: new Set([
    'IDENTIFICATION', 'ENVIRONMENT', 'DATA', 'PROCEDURE', 'DIVISION', 'SECTION',
    'PROGRAM-ID', 'SELECT', 'ASSIGN', 'TO', 'ORGANIZATION', 'IS', 'ACCESS', 'MODE',
    'INDEXED', 'SEQUENTIAL', 'RANDOM', 'DYNAMIC', 'RECORD', 'KEY', 'FILE', 'STATUS',
    'WORKING-STORAGE', 'LOCAL-STORAGE', 'LINKAGE', 'FD', 'PIC', 'PICTURE', 'USAGE',
    'COMP', 'COMP-1', 'COMP-2', 'COMP-3', 'COMP-4', 'COMP-5', 'DISPLAY', 'SIGN',
    'LEADING', 'TRAILING', 'SEPARATE', 'VALUE', 'VALUES', 'REDEFINES', 'OCCURS',
    'TIMES', 'DEPENDING', 'ON', 'ASCENDING', 'DESCENDING', 'INDEXED', 'BY', 'COPY',
    'REPLACING', 'MOVE', 'CORR', 'INITIALIZE', 'ADD', 'SUBTRACT', 'MULTIPLY',
    'DIVIDE', 'GIVING', 'REMAINDER', 'COMPUTE', 'ROUNDED', 'SIZE', 'ERROR', 'IF',
    'ELSE', 'END-IF', 'EVALUATE', 'TRUE', 'WHEN', 'OTHER', 'END-EVALUATE', 'PERFORM',
    'UNTIL', 'VARYING', 'FROM', 'TEST', 'BEFORE', 'AFTER', 'END-PERFORM', 'SEARCH',
    'ALL', 'END-SEARCH', 'SET', 'UP', 'STRING', 'UNSTRING', 'DELIMITED', 'INTO',
    'INSPECT', 'TALLYING', 'CALL', 'USING', 'REFERENCE', 'CONTENT', 'OPEN', 'INPUT',
    'OUTPUT', 'I-O', 'EXTEND', 'READ', 'AT', 'END', 'NOT', 'END-READ', 'WRITE',
    'REWRITE', 'DELETE', 'CLOSE', 'STOP', 'RUN', 'GOBACK', 'EXIT', 'PARAGRAPH',
    'EXEC', 'CICS', 'SQL', 'END-EXEC', 'GET', 'PUT', 'CONTAINER', 'CHANNEL', 'RESP',
    'LINK', 'XCTL', 'RETURN', 'TRANSID', 'COMMAREA', 'JSON', 'GENERATE', 'END-JSON',
    'FUNCTION', 'NUMERIC', 'HIGH-VALUES', 'LOW-VALUES', 'SPACES', 'ZEROS',
    'DFHRESP', 'NORMAL', 'EXCEPTION', 'COUNT', 'IN', 'OF', 'SEND', 'RECEIVE',
    'MAP', 'MAPONLY', 'DATAONLY', 'ERASE', 'ERASEAUP', 'CURSOR', 'TRANSID',
    'WRITEQ', 'READQ', 'DELETEQ', 'TS', 'TD', 'MAIN', 'AUXILIARY', 'UPDATE',
    'UNLOCK', 'STARTBR', 'READNEXT', 'READPREV', 'ENDBR', 'RESETBR', 'SYNCPOINT',
    'ROLLBACK', 'GETMAIN', 'FREEMAIN', 'ENQ', 'DEQ', 'HANDLE', 'CONDITION',
    'ABEND', 'ABCODE', 'DFHMSD', 'DFHMDI', 'DFHMDF', 'POS', 'LENGTH', 'ATTRB',
    'UNPROT', 'PROT', 'ASKIP', 'BRT', 'NORM', 'DRK', 'FSET', 'IC', 'MDT',
    'DFHAID', 'DFHENTER', 'DFHPF3', 'DFHCLEAR', 'MAPFAIL', 'CEMT', 'CEDA',
    'CEDF', 'CECI', 'CESN', 'XPED', 'XPRT', 'DDIO', 'BEFORE', 'AFTER', 'WATCH',
    'KEEP', 'PEEK', 'GO',
  ]),
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'INSERT', 'INTO', 'VALUES',
    'UPDATE', 'SET', 'DELETE', 'MERGE', 'MATCHED', 'THEN', 'WHEN', 'JOIN', 'LEFT',
    'RIGHT', 'FULL', 'OUTER', 'CROSS', 'INNER', 'ON', 'GROUP', 'BY', 'HAVING',
    'ORDER', 'DESC', 'ASC', 'FETCH', 'FIRST', 'ROWS', 'ONLY', 'OFFSET', 'WITH',
    'HOLD', 'UR', 'CS', 'RS', 'RR', 'AS', 'UNION', 'ALL', 'INTERSECT', 'EXCEPT',
    'OVER', 'PARTITION', 'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'LAG', 'LEAD',
    'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'NULLIF', 'CASE', 'ELSE',
    'END', 'BETWEEN', 'IN', 'IS', 'NULL', 'EXISTS', 'LIKE', 'ESCAPE', 'DISTINCT',
    'CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'TABLE', 'PRIMARY', 'FOREIGN', 'KEY',
    'DEFAULT', 'CHECK', 'UNIQUE', 'REFERENCES', 'GRANT', 'REVOKE', 'INT',
    'DECIMAL', 'CHAR', 'VARCHAR', 'DATE', 'TIMESTAMP', 'COMMIT', 'ROLLBACK',
    'SAVEPOINT', 'EXEC', 'SQL', 'END-EXEC', 'DECLARE', 'CURSOR', 'FOR', 'OPEN',
    'CLOSE', 'INCLUDE', 'SQLCA', 'BIND', 'PACKAGE', 'MEMBER', 'OWNER',
    'QUALIFIER', 'ISOLATION', 'CURRENTDATA', 'VALIDATE', 'RELEASE', 'ACTION',
    'REPLACE', 'EXPLAIN', 'VERSION', 'AUTO', 'SERVICE', 'YEAR', 'SUBSTR',
    'SQLENCODING', 'DESCRIPTION', 'OPTIMIZE', 'SKIP', 'LOCKED', 'DATA',
  ]),
  rexx: new Set([
    'REXX', 'PARSE', 'ARG', 'VAR', 'VALUE', 'WITH', 'PULL', 'PUSH', 'QUEUE',
    'SAY', 'ADDRESS', 'TSO', 'ISPEXEC', 'ISREDIT', 'DSNREXX', 'SDSF', 'EXECIO',
    'DISKR', 'DISKW', 'STEM', 'FINIS', 'OPEN', 'IF', 'THEN', 'ELSE', 'DO',
    'END', 'WHILE', 'UNTIL', 'FOREVER', 'TO', 'BY', 'LEAVE', 'ITERATE',
    'SELECT', 'WHEN', 'OTHERWISE', 'CALL', 'PROCEDURE', 'EXPOSE', 'RETURN',
    'EXIT', 'SIGNAL', 'ON', 'OFF', 'NOVALUE', 'ERROR', 'SYNTAX', 'HALT',
    'FAILURE', 'TRACE', 'NUMERIC', 'DIGITS', 'DROP', 'UPPER', 'INTERPRET',
    'EXECSQL', 'CONNECT', 'DISCONNECT', 'SUBSTR', 'POS', 'LASTPOS', 'STRIP',
    'SPACE', 'TRANSLATE', 'CHANGESTR', 'WORDS', 'WORD', 'SUBWORD', 'WORDPOS',
    'DELWORD', 'OVERLAY', 'COPIES', 'LEFT', 'RIGHT', 'CENTER', 'LENGTH',
    'DATE', 'TIME', 'DATATYPE', 'ABBREV', 'VERIFY', 'X2D', 'D2X', 'C2X',
    'X2C', 'B2X', 'X2B', 'MAX', 'MIN', 'ABS', 'FORMAT', 'ERRORTEXT', 'USERID',
    'SYSDSN', 'LISTDSI', 'OUTTRAP', 'MSG', 'ALLOC', 'FREE', 'DA', 'FI', 'SHR',
    'OLD', 'MOD', 'NEW', 'CATALOG', 'DELETE', 'REUSE', 'LMINIT', 'LMOPEN',
    'LMMFIND', 'LMFREE', 'DISPLAY', 'PANEL', 'TBCREATE', 'TBADD', 'TBDISPL',
    'MACRO', 'CHANGE', 'ALL', 'FIND', 'ISFEXEC', 'ISFLOG', 'RESULT', 'RC',
    'SIGL', 'SQLCODE', 'DELSTACK', 'NEWSTACK', 'RXSUBCOM', 'QUEUED', 'NOP',
  ]),
  json: new Set(['true', 'false', 'null']),
  cmd: new Set([
    'DEMAND', 'LREQ', 'LQ', 'LACT', 'LRDY', 'LRLOG', 'LJOB', 'FSTRUC', 'HOLD',
    'RELEASE', 'RESTART', 'ADDRQ', 'DELRQ', 'POST', 'CANCEL', 'PURGE', 'RESOLV',
    'LIST', 'ALL', 'SPAN', 'JOB', 'STEP', 'USR', 'MOVE', 'ELEMENT', 'FROM',
    'ENVIRONMENT', 'SYSTEM', 'SUBSYSTEM', 'TYPE', 'STAGE', 'TO', 'OPTIONS', 'CCID',
    'COMMENT', 'WITH', 'HISTORY', 'CAST', 'APPROVE', 'EXECUTE', 'COMMIT',
    'BACKOUT', 'AUDIT', 'FREEZE', 'REVERT', 'INSTALL', 'GENERATE', 'RETRIEVE',
    'UPDATE', 'CREATE', 'MODIFY', 'ADD', 'SIGNIN', 'SIGNOUT', 'SHIP', 'zowe',
    'endevor', 'retrieve', 'generate', 'element', 'ON', 'DO', 'COND', 'RERUN',
    'NOTOK', 'OK', 'SHOUT', 'PGMST', 'PROCST', 'CODES',
  ]),
};

function tokenizeLine(line: string, lang: CodeLang): Token[] {
  const trimmed = line.trimStart();
  if (!trimmed) return [{ text: line || ' ', color: COLORS.plain }];

  // Full-line comments
  if (
    (lang === 'jcl' && (trimmed.startsWith('//*') || (trimmed.startsWith('/*') && trimmed.length === 2))) ||
    (lang === 'cobol' && trimmed.startsWith('*')) ||
    (lang === 'sql' && trimmed.startsWith('--')) ||
    (lang === 'rexx' && trimmed.startsWith('/*') && trimmed.endsWith('*/')) ||
    (lang === 'cmd' && trimmed.startsWith('*'))
  ) {
    return [{ text: line, color: COLORS.comment }];
  }

  // JSON key-value coloring
  if (lang === 'json') {
    const tokens: Token[] = [];
    const regex = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(line)) !== null) {
      if (m.index > last) tokens.push({ text: line.slice(last, m.index), color: COLORS.plain });
      if (m[1]) {
        tokens.push({ text: m[1], color: m[2] ? COLORS.key : COLORS.string });
        if (m[2]) tokens.push({ text: m[2], color: COLORS.plain });
      } else if (m[3]) {
        tokens.push({ text: m[3], color: COLORS.verb, bold: true });
      } else {
        tokens.push({ text: m[0], color: COLORS.number });
      }
      last = regex.lastIndex;
    }
    if (last < line.length) tokens.push({ text: line.slice(last), color: COLORS.plain });
    return tokens;
  }

  const kw = KEYWORDS[lang];
  const tokens: Token[] = [];
  let i = 0;

  if (lang === 'jcl' && line.startsWith('//')) {
    tokens.push({ text: '//', color: COLORS.jclPrefix, bold: true });
    i = 2;
  }

  const rest = line.slice(i);
  const regex = /('[^']*')|("[^"]*")|(%%[A-Z0-9_$]+|&[A-Z0-9_]+|:[A-Z0-9_-]+)|((?<![A-Za-z0-9_])(?:S0C[0-9A-F]|S013-\d+|S[0-9A-F]{3}|U\d{4}|-\d{3}|00C9[0-9A-F]{4}|20\d{2}|21\d{2})\b)|(\b[A-Za-z][A-Za-z0-9_-]*\b)|(\b\d+\b)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(rest)) !== null) {
    if (m.index > last) {
      tokens.push({ text: rest.slice(last, m.index), color: COLORS.plain });
    }
    const word = m[0];
    if (m[1] || m[2]) {
      tokens.push({ text: word, color: COLORS.string });
    } else if (m[3]) {
      tokens.push({ text: word, color: COLORS.verb });
    } else if (m[4]) {
      tokens.push({ text: word, color: COLORS.codeErr, bold: true });
    } else if (m[5]) {
      const upper = word.toUpperCase();
      if (kw.has(upper) || kw.has(word)) {
        tokens.push({ text: word, color: COLORS.keyword, bold: true });
      } else {
        tokens.push({ text: word, color: COLORS.plain });
      }
    } else if (m[6]) {
      tokens.push({ text: word, color: COLORS.number });
    }
    last = regex.lastIndex;
  }
  if (last < rest.length) {
    tokens.push({ text: rest.slice(last), color: COLORS.plain });
  }
  return tokens;
}

export function inferCodeLang(label: string, code: string): CodeLang {
  const l = label.toLowerCase();
  if (code.trimStart().startsWith('{') || l.includes('json')) return 'json';
  if (
    l.includes('rexx') ||
    code.trimStart().toUpperCase().startsWith('/* REXX') ||
    code.includes('ADDRESS TSO') ||
    code.includes('EXECIO') ||
    code.includes('DSNREXX') ||
    code.includes('ISREDIT') ||
    code.includes('ISPEXEC')
  ) return 'rexx';
  if (l.includes('sql') || l.includes('db2') || l.includes('bind') || l.includes('dclgen') || l.includes('impact')) return 'sql';
  if (l.includes('cobol') || l.includes('select') || l.includes('search') || l.includes('cics') || l.includes('bms') || l.includes('xped') || l.includes('comp-3') || l.includes('level-88') || l.includes('redefines')) return 'cobol';
  if (l.includes('ca 7') || l.includes('endevor') || l.includes('changeman') || l.includes('zowe') || l.includes('control-m')) return 'cmd';
  if (code.trimStart().startsWith('//') || l.includes('jcl') || l.includes('dfsort') || l.includes('icetool') || l.includes('idcams') || l.includes('ieb') || l.includes('ieh') || l.includes('adrdssu') || l.includes('sdsf')) return 'jcl';
  return 'cmd';
}

export const CodeBlock = memo(function CodeBlock({
  label,
  code,
  lang,
  annotations,
  highlightLine,
  interactiveLines = false,
  selectedLine,
  onSelectLine,
  tone = 'default',
  showLineNumbers = true,
  compact = false,
}: {
  label: string;
  code: string;
  lang?: CodeLang;
  annotations?: LineAnnotation[];
  highlightLine?: number; // 1-indexed
  interactiveLines?: boolean;
  selectedLine?: number | null;
  onSelectLine?: (lineNum: number) => void;
  tone?: 'default' | 'bad' | 'good';
  showLineNumbers?: boolean;
  compact?: boolean;
}) {
  const { theme, fonts, fontScale } = useAppTheme();
  const [copied, setCopied] = useState(false);
  const [activeNoteLine, setActiveNoteLine] = useState<number | null>(null);

  const resolvedLang = lang ?? inferCodeLang(label, code);
  const tokenizedLines = useMemo(
    () => code.split('\n').map((raw) => tokenizeLine(raw, resolvedLang)),
    [code, resolvedLang]
  );
  const noteMap = useMemo(() => {
    const map = new Map<number, string>();
    if (annotations) {
      for (const a of annotations) map.set(a.line, a.text);
    }
    return map;
  }, [annotations]);

  const borderColor =
    tone === 'bad'
      ? 'rgba(251, 113, 133, 0.45)'
      : tone === 'good'
        ? 'rgba(52, 211, 153, 0.45)'
        : theme.mode === 'light'
          ? '#1E293B'
          : 'rgba(255,255,255,0.12)';

  const headerTint =
    tone === 'bad'
      ? 'rgba(251, 113, 133, 0.14)'
      : tone === 'good'
        ? 'rgba(52, 211, 153, 0.14)'
        : 'rgba(255, 255, 255, 0.04)';

  const handleCopy = async () => {
    try {
      const clipboard = require('expo-clipboard') as { setStringAsync?: (s: string) => Promise<boolean> };
      if (typeof clipboard.setStringAsync === 'function') {
        await clipboard.setStringAsync(code);
        triggerHaptic('success');
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch {
      triggerHaptic('warning');
    }
  };

  const activeCallout =
    activeNoteLine !== null ? noteMap.get(activeNoteLine) : null;

  return (
    <View
      style={[
        styles.shell,
        {
          backgroundColor: theme.mode === 'light' ? '#0F172A' : '#0A0E17',
          borderColor,
        },
      ]}
    >
      <View style={[styles.header, { backgroundColor: headerTint }]}>
        <View style={styles.headerLeft}>
          <View style={styles.dots}>
            <View style={[styles.dot, { backgroundColor: '#FB7185' }]} />
            <View style={[styles.dot, { backgroundColor: '#FBBF24' }]} />
            <View style={[styles.dot, { backgroundColor: '#34D399' }]} />
          </View>
          <Text numberOfLines={1} style={[styles.label, { fontFamily: fonts.monoBold }]}>
            {label.toUpperCase()}
          </Text>
        </View>
        <Pressable onPress={() => void handleCopy()} style={styles.copyBtn}>
          {copied ? (
            <Check size={11} color="#4FD1A5" />
          ) : (
            <Copy size={11} color="#94A3B8" />
          )}
          <Text
            style={[
              styles.copyText,
              {
                color: copied ? '#4FD1A5' : '#94A3B8',
                fontFamily: fonts.mono,
              },
            ]}
          >
            {copied ? 'Copied' : 'Copy'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: compact ? 8 : 10, paddingHorizontal: 10 }}
      >
        <View>
          {tokenizedLines.map((tokens, idx) => {
            const lineNum = idx + 1;
            const hasNote = noteMap.has(lineNum);
            const isHighlighted = highlightLine === lineNum;
            const isSelected = selectedLine === lineNum || activeNoteLine === lineNum;
            const clickable = interactiveLines || hasNote;

            const rowBg = isSelected
              ? 'rgba(56, 189, 248, 0.22)'
              : isHighlighted
                ? tone === 'bad'
                  ? 'rgba(251, 113, 133, 0.18)'
                  : 'rgba(52, 211, 153, 0.18)'
                : 'transparent';

            return (
              <Pressable
                key={`ln-${lineNum}`}
                disabled={!clickable}
                onPress={() => {
                  triggerHaptic('tick');
                  if (interactiveLines && onSelectLine) {
                    onSelectLine(lineNum);
                  } else if (hasNote) {
                    setActiveNoteLine((cur) => (cur === lineNum ? null : lineNum));
                  }
                }}
                style={[styles.lineRow, { backgroundColor: rowBg }]}
              >
                {showLineNumbers ? (
                  <Text
                    style={[
                      styles.lineNum,
                      {
                        fontFamily: fonts.mono,
                        color: hasNote || isSelected ? '#38BDF8' : '#475569',
                      },
                    ]}
                  >
                    {String(lineNum).padStart(2, '0')}
                  </Text>
                ) : null}
                <Text
                  selectable={!clickable}
                  style={[
                    styles.codeText,
                    {
                      fontFamily: fonts.mono,
                      fontSize: scaleFont(compact ? 11 : 11.5, fontScale),
                      lineHeight: scaleFont(compact ? 16.5 : 17.5, fontScale),
                    },
                  ]}
                >
                  {tokens.map((tok, tIdx) => (
                    <Text
                      key={tIdx}
                      style={{
                        color: tok.color,
                        fontFamily: tok.bold ? fonts.monoBold : fonts.mono,
                      }}
                    >
                      {tok.text}
                    </Text>
                  ))}
                </Text>
                {hasNote ? (
                  <Info size={11} color="#38BDF8" style={{ marginLeft: 8 }} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {activeCallout ? (
        <View style={styles.callout}>
          <Info size={13} color="#38BDF8" style={{ marginTop: 1 }} />
          <Text style={[styles.calloutText, { fontFamily: fonts.regular }]}>
            Line {activeNoteLine}: {activeCallout}
          </Text>
        </View>
      ) : noteMap.size > 0 ? (
        <View style={styles.hintBar}>
          <Text style={[styles.hintBarText, { fontFamily: fonts.mono }]}>
            TAP BLUE-NUMBERED LINES TO INSPECT ({noteMap.size})
          </Text>
        </View>
      ) : null}
    </View>
  );
});

export const BeforeAfterDiff = memo(function BeforeAfterDiff({
  title,
  badLabel,
  badCode,
  goodLabel,
  goodCode,
  why,
  lang,
}: {
  title: string;
  badLabel: string;
  badCode: string;
  goodLabel: string;
  goodCode: string;
  why: string;
  lang: CodeLang;
}) {
  const { theme, fonts, fontScale } = useAppTheme();
  const [view, setView] = useState<'bad' | 'good'>('bad');

  return (
    <View style={styles.diffWrap}>
      <View style={styles.diffTop}>
        <Text style={[styles.diffTitle, { color: theme.textPrimary, fontFamily: fonts.semibold }]}>
          {title}
        </Text>
        <View style={[styles.diffToggle, { backgroundColor: theme.glassFillInset, borderColor: theme.border }]}>
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              setView('bad');
            }}
            style={[
              styles.diffPill,
              view === 'bad' ? { backgroundColor: theme.danger } : null,
            ]}
          >
            <Text
              style={[
                styles.diffPillText,
                {
                  color: view === 'bad' ? '#FFFFFF' : theme.textSecondary,
                  fontFamily: fonts.monoBold,
                },
              ]}
            >
              TRAP
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              setView('good');
            }}
            style={[
              styles.diffPill,
              view === 'good' ? { backgroundColor: theme.success } : null,
            ]}
          >
            <Text
              style={[
                styles.diffPillText,
                {
                  color: view === 'good' ? '#FFFFFF' : theme.textSecondary,
                  fontFamily: fonts.monoBold,
                },
              ]}
            >
              PROD FIX
            </Text>
          </Pressable>
        </View>
      </View>

      <CodeBlock
        label={view === 'bad' ? badLabel : goodLabel}
        code={view === 'bad' ? badCode : goodCode}
        lang={lang}
        tone={view === 'bad' ? 'bad' : 'good'}
        compact
      />

      <Text style={[styles.diffWhy, { color: theme.textSecondary, fontFamily: fonts.regular, fontSize: scaleFont(12.2, fontScale), lineHeight: scaleFont(17.5, fontScale) }]}>
        {why}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  shell: {
    borderRadius: APP_RADIUS.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  label: {
    fontSize: 9.2,
    letterSpacing: 0.7,
    color: '#94A3B8',
    flex: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  copyText: {
    fontSize: 9.5,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  lineNum: {
    width: 24,
    fontSize: 10,
    marginRight: 8,
    fontVariant: ['tabular-nums'],
  },
  codeText: {
    lineHeight: 17.5,
    color: '#E2E8F0',
  },
  callout: {
    flexDirection: 'row',
    gap: 7,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    alignItems: 'flex-start',
  },
  calloutText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: '#E0F2FE',
  },
  hintBar: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  hintBarText: {
    fontSize: 8.8,
    letterSpacing: 0.7,
    color: '#38BDF8',
  },
  diffWrap: {
    gap: 8,
  },
  diffTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  diffTitle: {
    fontSize: 13.5,
    flex: 1,
  },
  diffToggle: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 2,
  },
  diffPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  diffPillText: {
    fontSize: 9,
    letterSpacing: 0.5,
  },
  diffWhy: {
    fontSize: 12.2,
    lineHeight: 17.5,
  },
});
