import { Image, Text, View, StyleSheet } from '@react-pdf/renderer';

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    marginBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#e5e5e5',
  },
  doctorBlock: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  photo: { width: 18, height: 18, borderRadius: 9 },
  doctorName: { fontFamily: 'Helvetica', fontSize: 9, color: '#666' },
  patientName: { fontFamily: 'Helvetica-Bold', fontSize: 10, color: '#0a1400' },
  pageInfo: { fontFamily: 'Courier', fontSize: 8, color: '#999' },
});

export function PageHeader(props: {
  doctorName: string;
  doctorPhotoUrl: string;
  patientName: string;
}) {
  return (
    <View style={s.header} fixed>
      <View style={s.doctorBlock}>
        <Image src={props.doctorPhotoUrl} style={s.photo} />
        <Text style={s.doctorName}>{props.doctorName}</Text>
      </View>
      <Text style={s.patientName}>{props.patientName}</Text>
      <Text style={s.pageInfo} render={({ pageNumber, totalPages }) => `Pág ${pageNumber} de ${totalPages}`} />
    </View>
  );
}
