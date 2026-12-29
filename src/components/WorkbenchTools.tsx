import { CheckCircle2, Minus, Plus, Search, X, XCircle } from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CodeBlock } from '@/components/CodeBlock';
import { GlassCard } from '@/components/ui/FrostedPrimitives';
import { ERROR_DECODER_ENTRIES, type DecoderEntry } from '@/data/errorDecoder';
import { triggerHaptic } from '@/services/haptics';
import { useAppTheme } from '@/store/useAppStore';
import { APP_RADIUS } from '@/theme/appTheme';

type UsageMode = 'COMP-3' | 'COMP' | 'COMP-5' | 'DISPLAY' | 'SIGN SEP';
type CondOp = 'GT' | 'GE' | 'LT' | 'LE' | 'EQ' | 'NE';

const RC_OPTIONS = [0, 4, 8, 12, 16];
const COND_OPS: CondOp[] = ['GT', 'GE', 'LT', 'LE', 'EQ', 'NE'];

function computeBytes(totalDigits: number, usage: UsageMode): { bytes: number; formula: string } {
  if (usage === 'COMP-3') {
    const bytes = Math.floor((totalDigits + 2) / 2);
    return { bytes, formula: `INT((${totalDigits} + 2) / 2) = ${bytes} bytes` };
  }
  if (usage === 'COMP' || usage === 'COMP-5') {
    const bytes = totalDigits <= 4 ? 2 : totalDigits <= 9 ? 4 : 8;
    const label = bytes === 2 ? 'Halfword' : bytes === 4 ? 'Fullword' : 'Doubleword';
    return { bytes, formula: `${label} binary = ${bytes} bytes` };
  }
  if (usage === 'SIGN SEP') {
    return { bytes: totalDigits + 1, formula: `${totalDigits} digits + 1 sign byte = ${totalDigits + 1} bytes` };
  }
  return { bytes: totalDigits, formula: `1 byte per digit (overpunched sign) = ${totalDigits} bytes` };
}

function buildComp3Nibbles(intDigits: number, decDigits: number, negative: boolean, sampleInt: number): string[] {
  const total = intDigits + decDigits;
  const maxVal = Math.pow(10, total) - 1;
  const clamped = Math.min(maxVal, Math.max(0, Math.abs(sampleInt)));
  const str = String(clamped).padStart(total, '0');
  const nibbles = str.split('');
  nibbles.push(negative ? 'D' : 'C');
  // Pad left with 0 nibble if odd nibble count so bytes pair evenly
  if (nibbles.length % 2 === 1) {
    nibbles.unshift('0');
  }
  return nibbles;
}

export const Comp3Calculator = memo(function Comp3Calculator() {
  const { theme, fonts } = useAppTheme();
  const [intDigits, setIntDigits] = useState(5);
  const [decDigits, setDecDigits] = useState(2);
  const [usage, setUsage] = useState<UsageMode>('COMP-3');
  const [negative, setNegative] = useState(true);
  const [sampleText, setSampleText] = useState('123456');

  const totalDigits = intDigits + decDigits;
  const active = computeBytes(totalDigits, usage);
  const parsedSample = Number(sampleText.replace(/[^0-9]/g, '')) || 0;
  const nibbles = useMemo(
    () => buildComp3Nibbles(intDigits, decDigits, negative, parsedSample),
    [decDigits, intDigits, negative, parsedSample]
  );

  const bytePairs = useMemo(() => {
    const out: [string, string][] = [];
    for (let i = 0; i < nibbles.length; i += 2) {
      out.push([nibbles[i], nibbles[i + 1]]);
    }
    return out;
  }, [nibbles]);

  const picStr =
    `PIC S9(${intDigits})` + (decDigits > 0 ? `V9(${decDigits})` : '') + (usage === 'SIGN SEP' ? ' SIGN TRAILING SEPARATE' : ` ${usage}`);

  const allUsages: UsageMode[] = ['COMP-3', 'COMP', 'COMP-5', 'DISPLAY', 'SIGN SEP'];

  return (
    <GlassCard padding={16} style={{ marginBottom: 14 }}>
      <Text style={[styles.toolEyebrow, { color: theme.primary, fontFamily: fonts.monoBold }]}>
        INTERACTIVE WORKBENCH
      </Text>
      <Text style={[styles.toolTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
        COBOL PIC & COMP-3 Byte Lab
      </Text>

      <CodeBlock
        label="LIVE DECLARATION"
        code={`05 WS-AMOUNT  ${picStr}.`}
        lang="cobol"
        showLineNumbers={false}
        compact
      />

      {/* Usage Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
        {allUsages.map((u) => {
          const isAct = usage === u;
          return (
            <Pressable
              key={u}
              onPress={() => {
                triggerHaptic('tick');
                setUsage(u);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: isAct ? theme.primary : theme.glassFillInset,
                  borderColor: isAct ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: isAct ? '#FFFFFF' : theme.textSecondary, fontFamily: fonts.monoBold },
                ]}
              >
                {u}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Steppers */}
      <View style={styles.stepperGrid}>
        <View style={[styles.stepperCard, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
          <Text style={[styles.stepLbl, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            INTEGER (9)
          </Text>
          <View style={styles.stepCtrl}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setIntDigits((v) => Math.max(1, v - 1));
              }}
              style={[styles.stepBtn, { backgroundColor: theme.card }]}
            >
              <Minus size={15} color={theme.textPrimary} />
            </Pressable>
            <Text style={[styles.stepVal, { color: theme.textPrimary, fontFamily: fonts.display }]}>
              {intDigits}
            </Text>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setIntDigits((v) => Math.min(13, v + 1));
              }}
              style={[styles.stepBtn, { backgroundColor: theme.card }]}
            >
              <Plus size={15} color={theme.textPrimary} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.stepperCard, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
          <Text style={[styles.stepLbl, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            DECIMAL (V9)
          </Text>
          <View style={styles.stepCtrl}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setDecDigits((v) => Math.max(0, v - 1));
              }}
              style={[styles.stepBtn, { backgroundColor: theme.card }]}
            >
              <Minus size={15} color={theme.textPrimary} />
            </Pressable>
            <Text style={[styles.stepVal, { color: theme.textPrimary, fontFamily: fonts.display }]}>
              {decDigits}
            </Text>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setDecDigits((v) => Math.min(4, v + 1));
              }}
              style={[styles.stepBtn, { backgroundColor: theme.card }]}
            >
              <Plus size={15} color={theme.textPrimary} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Result Banner */}
      <View style={[styles.resultBox, { backgroundColor: theme.primarySoft, borderColor: theme.borderAccent }]}>
        <Text style={[styles.resultNum, { color: theme.primary, fontFamily: fonts.display }]}>
          {active.bytes} BYTES
        </Text>
        <Text style={[styles.resultFormula, { color: theme.textPrimary, fontFamily: fonts.mono }]}>
          {active.formula}
        </Text>
      </View>

      {/* Sample Value & Sign for COMP-3 Nibble Visualizer */}
      {usage === 'COMP-3' ? (
        <View style={{ marginTop: 12 }}>
          <View style={styles.sampleRow}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setNegative((n) => !n);
              }}
              style={[
                styles.signBtn,
                { backgroundColor: negative ? theme.dangerSoft : theme.successSoft, borderColor: negative ? theme.borderDanger : theme.borderSuccess },
              ]}
            >
              <Text
                style={{
                  color: negative ? theme.danger : theme.success,
                  fontFamily: fonts.monoBold,
                  fontSize: 13,
                }}
              >
                {negative ? 'NEG (-)' : 'POS (+)'}
              </Text>
            </Pressable>
            <TextInput
              value={sampleText}
              onChangeText={(t) => setSampleText(t.replace(/[^0-9]/g, '').slice(0, totalDigits))}
              keyboardType="number-pad"
              placeholder="Digits"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.sampleInput,
                {
                  backgroundColor: theme.glassFillInset,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                  fontFamily: fonts.monoBold,
                },
              ]}
            />
          </View>

          <Text style={[styles.hexLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
            PACKED HEX BYTES ({bytePairs.length}B · SIGN NIBBLE {negative ? 'D' : 'C'})
          </Text>
          <View style={styles.byteStrip}>
            {bytePairs.map(([hi, lo], idx) => {
              const isSignByte = idx === bytePairs.length - 1;
              return (
                <View
                  key={`b-${idx}`}
                  style={[
                    styles.byteBox,
                    {
                      backgroundColor: theme.mode === 'light' ? '#0F172A' : '#0A0E17',
                      borderColor: isSignByte ? (negative ? '#FB7185' : '#34D399') : '#334155',
                    },
                  ]}
                >
                  <Text style={[styles.nibbleTxt, { color: '#7DD3FC', fontFamily: fonts.monoBold }]}>
                    {hi}
                  </Text>
                  <Text
                    style={[
                      styles.nibbleTxt,
                      {
                        color: isSignByte ? (negative ? '#FB7185' : '#34D399') : '#7DD3FC',
                        fontFamily: fonts.monoBold,
                      },
                    ]}
                  >
                    {lo}
                  </Text>
                  <Text style={[styles.byteIdx, { fontFamily: fonts.mono }]}>B{idx + 1}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Compact Comparison Table */}
      <View style={[styles.cmpRow, { borderTopColor: theme.borderSubtle }]}>
        {allUsages.map((u) => {
          const b = computeBytes(totalDigits, u).bytes;
          const isAct = u === usage;
          return (
            <View key={u} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={[styles.cmpVal, { color: isAct ? theme.primary : theme.textPrimary, fontFamily: fonts.monoBold }]}>
                {b}B
              </Text>
              <Text numberOfLines={1} style={[styles.cmpLbl, { color: theme.textSecondary, fontFamily: fonts.mono }]}>
                {u === 'SIGN SEP' ? 'SEP' : u}
              </Text>
            </View>
          );
        })}
      </View>
    </GlassCard>
  );
});

function evalCond(code: number, op: CondOp, prevRc: number): boolean {
  switch (op) {
    case 'GT': return code > prevRc;
    case 'GE': return code >= prevRc;
    case 'LT': return code < prevRc;
    case 'LE': return code <= prevRc;
    case 'EQ': return code === prevRc;
    case 'NE': return code !== prevRc;
  }
}

const OP_SYM: Record<CondOp, string> = {
  GT: '>',
  GE: '>=',
  LT: '<',
  LE: '<=',
  EQ: '=',
  NE: '≠',
};

const INVERT_SYM: Record<CondOp, string> = {
  GT: '<=',
  GE: '<',
  LT: '>=',
  LE: '>',
  EQ: '≠',
  NE: '=',
};

export const JclCondSimulator = memo(function JclCondSimulator() {
  const { theme, fonts } = useAppTheme();
  const [code, setCode] = useState(4);
  const [op, setOp] = useState<CondOp>('LT');
  const [prevRc, setPrevRc] = useState(8);

  const bypassed = evalCond(code, op, prevRc);
  const ifCode = `//CHK     IF (STEP01.RC ${INVERT_SYM[op]} ${code}) THEN\n//STEP02  EXEC PGM=PAYCALC\n//        ENDIF`;

  return (
    <GlassCard padding={16} style={{ marginBottom: 14 }}>
      <Text style={[styles.toolEyebrow, { color: theme.primary, fontFamily: fonts.monoBold }]}>
        INTERACTIVE SIMULATOR
      </Text>
      <Text style={[styles.toolTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
        JCL COND= Step-Bypass Tester
      </Text>

      <Text style={[styles.simLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
        COND CODE
      </Text>
      <View style={styles.btnGrid}>
        {RC_OPTIONS.map((v) => (
          <Pressable
            key={`c-${v}`}
            onPress={() => {
              triggerHaptic('tick');
              setCode(v);
            }}
            style={[
              styles.simPill,
              {
                backgroundColor: code === v ? theme.primary : theme.glassFillInset,
                borderColor: code === v ? theme.primary : theme.border,
              },
            ]}
          >
            <Text style={{ color: code === v ? '#FFFFFF' : theme.textPrimary, fontFamily: fonts.monoBold, fontSize: 12 }}>
              {v}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.simLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
        OPERATOR
      </Text>
      <View style={styles.btnGrid}>
        {COND_OPS.map((o) => (
          <Pressable
            key={`op-${o}`}
            onPress={() => {
              triggerHaptic('tick');
              setOp(o);
            }}
            style={[
              styles.simPill,
              {
                backgroundColor: op === o ? theme.primary : theme.glassFillInset,
                borderColor: op === o ? theme.primary : theme.border,
              },
            ]}
          >
            <Text style={{ color: op === o ? '#FFFFFF' : theme.textPrimary, fontFamily: fonts.monoBold, fontSize: 12 }}>
              {o}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.simLabel, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
        PREVIOUS STEP RC (STEP01)
      </Text>
      <View style={styles.btnGrid}>
        {RC_OPTIONS.map((v) => (
          <Pressable
            key={`rc-${v}`}
            onPress={() => {
              triggerHaptic('tick');
              setPrevRc(v);
            }}
            style={[
              styles.simPill,
              {
                backgroundColor: prevRc === v ? theme.warning : theme.glassFillInset,
                borderColor: prevRc === v ? theme.warning : theme.border,
              },
            ]}
          >
            <Text style={{ color: prevRc === v ? '#FFFFFF' : theme.textPrimary, fontFamily: fonts.monoBold, fontSize: 12 }}>
              {v}
            </Text>
          </Pressable>
        ))}
      </View>

      <View
        style={[
          styles.verdictBox,
          {
            backgroundColor: bypassed ? theme.dangerSoft : theme.successSoft,
            borderColor: bypassed ? theme.borderDanger : theme.borderSuccess,
          },
        ]}
      >
        {bypassed ? (
          <XCircle size={22} color={theme.danger} />
        ) : (
          <CheckCircle2 size={22} color={theme.success} />
        )}
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.verdictTitle,
              { color: bypassed ? theme.danger : theme.success, fontFamily: fonts.display },
            ]}
          >
            {bypassed ? 'STEP02 IS BYPASSED' : 'STEP02 EXECUTES'}
          </Text>
          <Text style={[styles.verdictDesc, { color: theme.textPrimary, fontFamily: fonts.mono }]}>
            Test: ({code} {OP_SYM[op]} {prevRc}) → {bypassed ? 'TRUE → SKIP' : 'FALSE → RUN'}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: 12 }}>
        <CodeBlock
          label={`EQUIVALENT IF/ENDIF FOR COND=(${code},${op})`}
          code={ifCode}
          lang="jcl"
          compact
          showLineNumbers={false}
        />
      </View>
    </GlassCard>
  );
});

const DECODER_CATS: ('ALL' | DecoderEntry['category'])[] = [
  'ALL',
  'ABEND',
  'FILE STATUS',
  'SQLCODE',
  'SQLSTATE',
  'CICS',
  'REXX',
  'SCHED / SCM',
];

export const ErrorCodeDecoder = memo(function ErrorCodeDecoder({
  initialQuery = '',
}: {
  initialQuery?: string;
}) {
  const { theme, fonts } = useAppTheme();
  const [query, setQuery] = useState(initialQuery);
  const [cat, setCat] = useState<'ALL' | DecoderEntry['category']>('ALL');
  const [showAll, setShowAll] = useState(false);

  const allResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ERROR_DECODER_ENTRIES.filter((item) => {
      if (cat !== 'ALL' && item.category !== cat) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.whatHappened.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [cat, query]);

  const capped = !showAll && query.trim() === '' && allResults.length > 10;
  const results = capped ? allResults.slice(0, 10) : allResults;

  return (
    <View>
      <View style={[styles.searchBox, { backgroundColor: theme.glassFillStrong, borderColor: theme.border }]}>
        <Search size={17} color={theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Type S0C7, -818, AEIM, ASRA, IRX0040I, C1G0265W..."
          placeholderTextColor={theme.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          style={[styles.searchInput, { color: theme.textPrimary, fontFamily: fonts.mono }]}
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <X size={16} color={theme.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
        {DECODER_CATS.map((c) => {
          const active = cat === c;
          return (
            <Pressable
              key={c}
              onPress={() => {
                triggerHaptic('tick');
                setCat(c);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.glassFillStrong,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textSecondary, fontFamily: fonts.monoBold }]}>
                {c}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {results.map((entry) => {
        const sevColor =
          entry.severity === 'error'
            ? theme.danger
            : entry.severity === 'warning'
              ? theme.warning
              : theme.primary;
        const sevBg =
          entry.severity === 'error'
            ? theme.dangerSoft
            : entry.severity === 'warning'
              ? theme.warningSoft
              : theme.primarySoft;

        return (
          <GlassCard key={`${entry.category}-${entry.code}`} padding={14} style={{ marginBottom: 10 }}>
            <View style={styles.decTop}>
              <View style={[styles.decBadge, { backgroundColor: sevBg }]}>
                <Text style={[styles.decCode, { color: sevColor, fontFamily: fonts.monoBold }]}>
                  {entry.code}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.decCat, { color: theme.textSecondary, fontFamily: fonts.monoBold }]}>
                  {entry.category}
                </Text>
                <Text style={[styles.decTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                  {entry.title}
                </Text>
              </View>
            </View>
            <Text style={[styles.decBody, { color: theme.textPrimary, fontFamily: fonts.regular }]}>
              {entry.whatHappened}
            </Text>
            <View style={[styles.checkBox, { backgroundColor: theme.glassFillInset, borderColor: theme.borderSubtle }]}>
              <Text style={[styles.checkLbl, { color: theme.primary, fontFamily: fonts.monoBold }]}>
                FIRST 60 SECONDS
              </Text>
              <Text style={[styles.checkTxt, { color: theme.textSecondary, fontFamily: fonts.regular }]}>
                {entry.first60sCheck}
              </Text>
            </View>
            <CodeBlock
              label="QUICK FIX"
              code={entry.fixSnippet}
              lang={
                entry.category === 'SQLCODE' || entry.category === 'SQLSTATE'
                  ? 'sql'
                  : entry.category === 'REXX'
                    ? 'rexx'
                    : entry.category === 'CICS' || entry.category === 'FILE STATUS' || entry.code === 'S0C7' || entry.code === 'S0C4' || entry.code === 'S0CB'
                      ? 'cobol'
                      : 'jcl'
              }
              showLineNumbers={false}
              compact
            />
          </GlassCard>
        );
      })}
      {capped ? (
        <Pressable
          onPress={() => {
            triggerHaptic('tick');
            setShowAll(true);
          }}
          style={[
            styles.showMoreBtn,
            { backgroundColor: theme.primarySoft, borderColor: theme.borderAccent },
          ]}
        >
          <Text style={{ color: theme.primary, fontFamily: fonts.semibold, fontSize: 13 }}>
            Show all {allResults.length} codes
          </Text>
        </Pressable>
      ) : null}
      {results.length === 0 ? (
        <GlassCard padding={22} style={{ alignItems: 'center' }}>
          <Text style={{ color: theme.textSecondary, fontFamily: fonts.medium, fontSize: 13.5 }}>
            No matching code found for &ldquo;{query}&rdquo;.
          </Text>
        </GlassCard>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  toolEyebrow: { fontSize: 9.5, letterSpacing: 1.0, marginBottom: 2 },
  toolTitle: { fontSize: 20, letterSpacing: -0.4, marginBottom: 12 },
  pillRow: { gap: 7, paddingVertical: 10 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 6 },
  chipText: { fontSize: 10.5, letterSpacing: 0.3 },
  stepperGrid: { flexDirection: 'row', gap: 10, marginTop: 4, marginBottom: 12 },
  stepperCard: { flex: 1, borderRadius: APP_RADIUS.md, borderWidth: 1, padding: 10, alignItems: 'center' },
  stepLbl: { fontSize: 9.5, letterSpacing: 0.6, marginBottom: 8 },
  stepCtrl: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepVal: { fontSize: 22, minWidth: 26, textAlign: 'center', fontVariant: ['tabular-nums'] },
  resultBox: { borderRadius: APP_RADIUS.md, borderWidth: 1, padding: 12, alignItems: 'center' },
  resultNum: { fontSize: 24, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  resultFormula: { fontSize: 11, marginTop: 2 },
  sampleRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  signBtn: { borderRadius: APP_RADIUS.sm, borderWidth: 1, paddingHorizontal: 12, height: 40, justifyContent: 'center' },
  sampleInput: { flex: 1, borderRadius: APP_RADIUS.sm, borderWidth: 1, paddingHorizontal: 12, height: 40, fontSize: 14 },
  hexLabel: { fontSize: 9.5, letterSpacing: 0.6, marginBottom: 6 },
  byteStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  byteBox: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 6, gap: 3 },
  nibbleTxt: { fontSize: 13.5 },
  byteIdx: { fontSize: 8.5, color: '#64748B', marginLeft: 3 },
  cmpRow: { flexDirection: 'row', marginTop: 14, paddingTop: 12, borderTopWidth: 1 },
  cmpVal: { fontSize: 14, fontVariant: ['tabular-nums'] },
  cmpLbl: { fontSize: 9, marginTop: 2 },
  simLabel: { fontSize: 9.5, letterSpacing: 0.6, marginTop: 10, marginBottom: 6 },
  btnGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  simPill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 7, minWidth: 46, alignItems: 'center' },
  verdictBox: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: APP_RADIUS.md, borderWidth: 1, padding: 13, marginTop: 14 },
  verdictTitle: { fontSize: 16.5, letterSpacing: -0.3 },
  verdictDesc: { fontSize: 11.5, marginTop: 2 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: APP_RADIUS.pill, borderWidth: 1, paddingHorizontal: 14, height: 46 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  decTop: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 8 },
  decBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, minWidth: 72, alignItems: 'center' },
  decCode: { fontSize: 12, fontVariant: ['tabular-nums'] },
  decCat: { fontSize: 9.2, letterSpacing: 0.6 },
  decTitle: { fontSize: 16, letterSpacing: -0.3 },
  decBody: { fontSize: 13, lineHeight: 18.5, marginBottom: 10 },
  checkBox: { borderRadius: APP_RADIUS.sm, borderWidth: 1, padding: 10, marginBottom: 10 },
  checkLbl: { fontSize: 9, letterSpacing: 0.6, marginBottom: 3 },
  checkTxt: { fontSize: 12.2, lineHeight: 17.5 },
  showMoreBtn: {
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
});
