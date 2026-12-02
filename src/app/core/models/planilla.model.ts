export interface Planilla {
  id: number;
  companyId: number;
  companyName?: string;
  code?: string;
  type?: string;
  period: string;
  periodStart?: string;
  periodEnd?: string;
  paymentDate?: string;
  status: PlanillaStatus;
  totalDevengado: number;
  totalDeducciones: number;
  totalNeto: number;
  totalAportes: number;
  employeeCount?: number;
  notes?: string;
  createdBy?: string;
  approvedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PlanillaStatus = 'BORRADOR' | 'EN_REVISION' | 'APROBADA' | 'PAGADA' | 'ANULADA';

export interface GeneratePlanillaRequest {
  companyId: number;
  period: string;
  notes?: string;
  // Campos colombianos
  tipoPlanilla?: string;
  tipoAportante?: string;
  tipoNomina?: string;
  sucursal?: string;
  formaPresentacion?: string;
  fechaPagoAportes?: string;
  incluirNovedades?: boolean;
  novedades?: NovedadConfig;
}

export interface NovedadConfig {
  incapacidades: boolean;
  licencias: boolean;
  vacaciones: boolean;
  libranzas: boolean;
  embargos: boolean;
  retroactivos: boolean;
  horasExtras: boolean;
  recargosNocturnos: boolean;
  comisiones: boolean;
  bonificaciones: boolean;
}

export interface StatusChangeRequest {
  status: PlanillaStatus;
}

export const STATUS_TRANSITIONS: Record<string, PlanillaStatus[]> = {
  BORRADOR: ['EN_REVISION', 'ANULADA'],
  EN_REVISION: ['APROBADA', 'BORRADOR', 'ANULADA'],
  APROBADA: ['PAGADA', 'ANULADA'],
  PAGADA: ['ANULADA']
};

// ═══ Catálogos PILA colombianos ═══

export const TIPOS_PLANILLA = [
  { code: 'E', name: 'Planilla Empleados', desc: 'Pago normal de aportes de empleados' },
  { code: 'Y', name: 'Planilla Independientes', desc: 'Pago de aportes de independientes' },
  { code: 'A', name: 'Planilla Cotizantes con Novedad', desc: 'Corrección con novedades' },
  { code: 'I', name: 'Planilla Independientes Empresas', desc: 'Independientes vinculados a empresas' },
  { code: 'M', name: 'Planilla Mora', desc: 'Pago de períodos en mora' },
  { code: 'N', name: 'Planilla Corrección (Nivelación)', desc: 'Corrección de planilla ya pagada' },
  { code: 'F', name: 'Planilla Empleados - Pago Fecha Retiro', desc: 'Pago posterior a retiro' },
  { code: 'H', name: 'Planilla Madres Comunitarias', desc: 'Madres y padres comunitarios ICBF' },
  { code: 'J', name: 'Planilla Empleados - Empresa Liquidada', desc: 'Empresa en liquidación' },
  { code: 'K', name: 'Planilla Estudiantes', desc: 'Estudiantes en práctica' },
  { code: 'S', name: 'Planilla Empleados Servicio Doméstico', desc: 'Servicio doméstico' },
  { code: 'T', name: 'Planilla Empleados de Entidades Beneficiarias del Sistema General de Participaciones', desc: 'SGP' },
  { code: 'U', name: 'Planilla de Uso UGPP', desc: 'Uso exclusivo UGPP' },
  { code: 'X', name: 'Planilla para pago de aportes del servicio doméstico en PILA', desc: 'Doméstico PILA' },
];

export const TIPOS_APORTANTE = [
  { code: '1', name: 'Empleador' },
  { code: '2', name: 'Independiente' },
  { code: '3', name: 'Entidad Pagadora de Pensiones' },
  { code: '4', name: 'Madre/Padre Comunitario' },
  { code: '5', name: 'Pagador de Aportes de los Concejales' },
  { code: '6', name: 'Cooperativa o Precooperativa de Trabajo Asociado' },
  { code: '7', name: 'Pagador Aportes Independientes Agremiados' },
  { code: '8', name: 'Misiones Diplomáticas y Organismos Internacionales' },
  { code: '9', name: 'Organizaciones Administradoras del Programa de Hogares de Bienestar' },
];

export const TIPOS_NOMINA = [
  { code: 'NORMAL', name: 'Nómina Normal', desc: 'Empleados con salario ordinario (hasta 13 SMLMV)', icon: 'groups' },
  { code: 'INTEGRAL', name: 'Nómina Integral', desc: 'Salario ≥ 13 SMLMV. Incluye factor prestacional (30%)', icon: 'workspace_premium' },
  { code: 'MIXTA', name: 'Nómina Mixta', desc: 'Incluye empleados con salario normal e integral', icon: 'join_inner' },
];

export const FORMAS_PRESENTACION = [
  { code: 'U', name: 'Único', desc: 'Un solo archivo para todos los cotizantes' },
  { code: 'S', name: 'Sucursal', desc: 'Separado por sucursal de la empresa' },
];