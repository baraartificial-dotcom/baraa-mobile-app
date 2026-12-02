
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

const ADMIN_ID = 'f711c5aa-8f0f-4f39-8abf-21ff8842d9fa';

type Counts = {
  appartements: number;
  clients: number;
  reservations: number;
  paiements: number;
  depenses: number;
  notifications: number;
};

const initialCounts: Counts = {
  appartements: 0,
  clients: 0,
  reservations: 0,
  paiements: 0,
  depenses: 0,
  notifications: 0,
};

const gold = '#C9A45C';
const dark = '#101010';

export default function AdminDashboard({
  session,
  onBack,
}: {
  session: Session;
  onBack: () => void;
}) {
  const [counts, setCounts] = useState<Counts>(initialCounts);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = session.user.id === ADMIN_ID;

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return;

    setError('');

    const tables = [
      ['Appartement', 'appartements'],
      ['clients', 'clients'],
      ['reservations', 'reservations'],
      ['paiements', 'paiements'],
      ['depenses', 'depenses'],
      ['notifications', 'notifications'],
    ] as const;

    const results = await Promise.all(
      tables.map(async ([table]) => {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });

        return { count, error, table };
      })
    );

    const failed = results.find((result) => result.error);

    if (failed) {
      setError(failed.error?.message ?? 'Erreur de chargement.');
    } else {
      const nextCounts = { ...initialCounts };

      results.forEach((result, index) => {
        const key = tables[index][1];
        nextCounts[key] = result.count ?? 0;
      });

      setCounts(nextCounts);
    }

    setLoading(false);
    setRefreshing(false);
  }, [isAdmin]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const refresh = async () => {
    setRefreshing(true);
    await loadDashboard();
  };

  if (!isAdmin) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Accès réservé</Text>
        <Text style={styles.muted}>
          Ce tableau de bord est réservé à l'administrateur BARA’A.
        </Text>
        <TouchableOpacity style={styles.button} onPress={onBack}>
          <Text style={styles.buttonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const cards = [
    { label: 'Appartements', value: counts.appartements },
    { label: 'Clients', value: counts.clients },
    { label: 'Réservations', value: counts.reservations },
    { label: 'Paiements', value: counts.paiements },
    { label: 'Dépenses', value: counts.depenses },
    { label: 'Notifications', value: counts.notifications },
  ];

  return (
    <View style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.logo}>BARA’A</Text>
        <Text style={styles.tag}>ESPACE ADMINISTRATION</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Text style={styles.title}>Tableau de bord</Text>
        <Text style={styles.muted}>
          Vue générale de votre activité BARA’A.
        </Text>

        {loading ? (
          <ActivityIndicator color="#000000" size="large" />
        ) : (
          <View style={styles.grid}>
            {cards.map((card) => (
              <View key={card.label} style={styles.card}>
                <Text style={styles.number}>{card.value}</Text>
                <Text style={styles.cardLabel}>{card.label}</Text>
              </View>
            ))}
          </View>
        )}

        {!!error && (
          <View style={styles.error}>
            <Text style={styles.errorText}>
              Impossible de charger les données : {error}
            </Text>
            <TouchableOpacity onPress={refresh}>
              <Text style={styles.link}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.info}>
          <Text style={styles.infoTitle}>Administration BARA’A</Text>
          <Text style={styles.muted}>
            Les données affichées proviennent directement de Supabase.
            Cet écran présente les nombres d'enregistrements, sans modifier
            les données existantes.
          </Text>
        </View>

        <TouchableOpacity style={styles.button} onPress={onBack}>
          <Text style={styles.buttonText}>Retour à l'application</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F5F0' },
  center: {
    flex: 1,
    backgroundColor: dark,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  header: {
    backgroundColor: dark,
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 2,
    borderBottomColor: gold,
  },
  logo: {
    color: gold,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: 5,
  },
  tag: { color: '#eee', fontSize: 10, marginTop: 6, letterSpacing: 2 },
  content: { padding: 18, paddingBottom: 40 },
  title: { color: dark, fontSize: 25, fontWeight: '900', marginBottom: 8 },
  muted: { color: '#777', fontSize: 14, lineHeight: 21, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  card: {
    width: '47%',
    minHeight: 105,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E1D4',
    padding: 16,
    justifyContent: 'center',
  },
  number: { color: '#8A682B', fontSize: 27, fontWeight: '900' },
  cardLabel: { color: dark, fontWeight: '700', marginTop: 5 },
  info: {
    backgroundColor: '#fff',
    borderRadius: 13,
    padding: 16,
    marginTop: 22,
    borderWidth: 1,
    borderColor: '#E8E1D4',
  },
  infoTitle: { color: dark, fontWeight: '900', fontSize: 17, marginBottom: 8 },
  button: {
    backgroundColor: dark,
    padding: 15,
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: { color: gold, fontWeight: '900' },
  error: {
    backgroundColor: '#FCE8E6',
    padding: 14,
    borderRadius: 10,
    marginTop: 16,
  },
  errorText: { color: '#9B1C1C', fontSize: 13 },
  link: { color: '#8A682B', fontWeight: '800', marginTop: 10 },
});
