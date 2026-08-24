import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';
import { fmtDate } from '../formatters';
import type { DoctorBrand } from '../brand';

const s = StyleSheet.create({
  page: { padding: 0 },
  gradient: { position: 'absolute', top: 0, left: 0, right: 0, height: 220 },
  container: { padding: 60, paddingTop: 100, flex: 1, justifyContent: 'space-between' },
  doctorBlock: { alignItems: 'flex-start' },
  photo: { width: 100, height: 100, borderRadius: 50, marginBottom: 16 },
  doctorName: { fontFamily: 'Helvetica-Bold', fontSize: 20, color: '#0a1400' },
  doctorMeta: { fontFamily: 'Helvetica', fontSize: 11, color: '#666', marginTop: 2 },
  divider: { width: 40, height: 2, backgroundColor: '#0a1400', marginTop: 20, marginBottom: 28 },
  prep: { fontFamily: 'Helvetica-Bold', fontSize: 9, letterSpacing: 2, color: '#666', textTransform: 'uppercase' },
  planTitle: { fontFamily: 'Helvetica-Bold', fontSize: 32, color: '#0a1400', marginTop: 4, lineHeight: 1.05 },
  patientName: { fontFamily: 'Helvetica-Bold', fontSize: 28, color: '#0a1400', marginTop: 12 },
  validity: { fontFamily: 'Courier', fontSize: 10, color: '#666', marginTop: 16 },
  tagline: { fontFamily: 'Helvetica-Bold', fontSize: 14, color: '#0a1400', marginTop: 32 },
  footer: { alignItems: 'flex-start' },
  poweredBy: { fontFamily: 'Helvetica', fontSize: 8, letterSpacing: 1, color: '#999', textTransform: 'uppercase' },
  apexyUrl: { fontFamily: 'Helvetica-Bold', fontSize: 10, color: '#0a1400', marginTop: 2 },
});

export function BrandedHero(props: {
  brand: DoctorBrand;
  doctorName: string;
  doctorCredential: string;
  planKind: 'nutrition' | 'workout';
  patientName: string;
  validFrom: string | null;
  validUntil: string | null;
}) {
  const planLabel = props.planKind === 'nutrition' ? 'Plano nutricional' : 'Plano de treino';

  return (
    <View style={s.page}>
      <View style={[s.gradient, { backgroundColor: props.brand.accentColorSoft }]} />
      <View style={s.container}>
        <View style={s.doctorBlock}>
          <Image src={props.brand.photoUrl} style={s.photo} />
          <Text style={s.doctorName}>{props.doctorName}</Text>
          <Text style={s.doctorMeta}>{props.doctorCredential}</Text>
          <View style={s.divider} />
          <Text style={s.prep}>{planLabel} preparado pra</Text>
          <Text style={s.patientName}>{props.patientName}</Text>
          {props.validFrom && (
            <Text style={s.validity}>
              Vigência: {fmtDate(props.validFrom)}{props.validUntil ? ` a ${fmtDate(props.validUntil)}` : ''}
            </Text>
          )}
          <Text style={s.tagline}>&ldquo;{props.brand.tagline}&rdquo;</Text>
        </View>
        <View style={s.footer}>
          <Text style={s.poweredBy}>Powered by</Text>
          <Text style={s.apexyUrl}>Apexy · apexy.com.br</Text>
        </View>
      </View>
    </View>
  );
}
