import { RotateCcw, ShieldAlert } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { APP_RADIUS } from '@/theme/appTheme';
import { FONTS } from '@/theme/typography';

interface Props {
  children: React.ReactNode;
  screenName?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ScreenErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message ? String(error.message).slice(0, 180) : 'Unexpected screen error.',
    };
  }

  componentDidCatch() {
    // Handled gracefully by local retry state
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.wrap}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <ShieldAlert size={24} color="#D9434F" />
          </View>
          <Text style={styles.title}>
            {this.props.screenName ? `${this.props.screenName} hit an issue` : 'Something went wrong'}
          </Text>
          <Text style={styles.msg}>{this.state.errorMessage}</Text>
          <Pressable
            onPress={this.handleRetry}
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.84 : 1 }]}
          >
            <RotateCcw size={16} color="#FFFFFF" />
            <Text style={styles.btnText}>Try again</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#EEF3FA',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.09)',
    padding: 24,
    alignItems: 'center',
    elevation: 4,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(217, 67, 79, 0.11)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: '#101622',
    textAlign: 'center',
    marginBottom: 8,
  },
  msg: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#4E5B6E',
    textAlign: 'center',
    marginBottom: 20,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#007AFF',
    borderRadius: APP_RADIUS.pill,
    paddingHorizontal: 22,
    height: 44,
  },
  btnText: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});
