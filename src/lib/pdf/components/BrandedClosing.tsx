import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { DoctorBrand } from '../brand';

const s = StyleSheet.create({
  container: { padding: 40, paddingTop: 80, flex: 1 },
  doctorBlock: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
  photo: { width: 120, height: 120, borderRadius: 60 },
  identity: { flex: 1 },
  sectionLabel: { fontFamily: 'Helvetica-Bold', fontSize: 9, letterSpacing: 2, color: '#666', textTransform: 'uppercase', marginBottom: 6 },
  doctorName: { fontFamily: 'Helvetica-Bold', fontSize: 22, color: '#0a1400' },
  doctorMeta: { fontFamily: 'Helvetica', fontSize: 11, color: '#666', marginTop: 4 },
  bio: { fontFamily: 'Helvetica', fontSize: 10, color: '#0a1400', marginTop: 14, lineHeight: 1.5 },
  contactBlock: { marginTop: 24, gap: 6 },
  contactLine: { fontFamily: 'Helvetica', fontSize: 10, color: '#0a1400' },
  qrSection: { marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 12 },
  qrImg: { width: 80, height: 80 },
  qrCta: { fontFamily: 'Helvetica', fontSize: 10, color: '#666', flex: 1 },
  qrUrl: { fontFamily: 'Courier', fontSize: 9, color: '#0a1400', marginTop: 4 },
  apexyBand: { marginTop: 40, padding: 24, borderRadius: 12, alignItems: 'center' },
  apexyHook: { fontFamily: 'Helvetica-Bold', fontSize: 13, color: '#0a1400', textAlign: 'center', marginBottom: 16 },
  apexyQr: { width: 80, height: 80, marginBottom: 12 },
  apexyTagline: { fontFamily: 'Helvetica', fontSize: 10, color: '#0a1400', textAlign: 'center' },
  apexyUrl: { fontFamily: 'Helvetica-Bold', fontSize: 11, color: '#0a1400', marginTop: 4 },
});

export function BrandedClosing(props: {
  brand: DoctorBrand;
  doctorName: string;
  doctorCredential: string;
  doctorBio: string | null;
  doctorPhone: string | null;
  doctorInstagram: string | null;
  doctorCity: string | null;
  consultMode: string | null;
  doctorQrDataUrl: string | null;
  doctorPublicUrl: string | null;
  apexyQrDataUrl: string;
}) {
  const modeLabel =
    props.consultMode === 'online' ? 'Atendimento online' :
    props.consultMode === 'presencial' ? 'Atendimento presencial' :
    props.consultMode === 'both' ? 'Atendimento online e presencial' :
    null;

  return (
    <View style={s.container}>
      <Text style={s.sectionLabel}>— Sobre sua/seu especialista</Text>
      <View style={s.doctorBlock}>
        <Image src={props.brand.photoUrl} style={s.photo} />
        <View style={s.identity}>
          <Text style={s.doctorName}>{props.doctorName}</Text>
          <Text style={s.doctorMeta}>{props.doctorCredential}</Text>
          {props.doctorBio && <Text style={s.bio}>{props.doctorBio}</Text>}
        </View>
      </View>

      <View style={s.contactBlock}>
        {props.doctorPhone && <Text style={s.contactLine}>WhatsApp: {props.doctorPhone}</Text>}
        {props.doctorInstagram && <Text style={s.contactLine}>Instagram: @{props.doctorInstagram}</Text>}
        {(props.doctorCity || modeLabel) && (
          <Text style={s.contactLine}>
            {[props.doctorCity, modeLabel].filter(Boolean).join(' · ')}
          </Text>
        )}
      </View>

      {props.doctorQrDataUrl && props.doctorPublicUrl && (
        <View style={s.qrSection}>
          <Image src={props.doctorQrDataUrl} style={s.qrImg} />
          <View>
            <Text style={s.qrCta}>Conheça mais →</Text>
            <Text style={s.qrUrl}>{props.doctorPublicUrl}</Text>
          </View>
        </View>
      )}

      <View style={[s.apexyBand, { backgroundColor: props.brand.accentColorSoft }]}>
        <Text style={s.apexyHook}>Quer um acompanhamento como esse?</Text>
        <Image src={props.apexyQrDataUrl} style={s.apexyQr} />
        <Text style={s.apexyTagline}>Apexy · Plataforma de saúde, treino e nutrição</Text>
        <Text style={s.apexyUrl}>apexy.com.br</Text>
      </View>
    </View>
  );
}
