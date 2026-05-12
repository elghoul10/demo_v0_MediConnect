export enum PatientStatus {
    NOUVEAU = 'NOUVEAU',
    SUIVI = 'SUIVI',
    CHRONIQUE = 'CHRONIQUE',
    ARCHIVE = 'ARCHIVE'
}

export enum ConsultationType {
    PRESENTIEL = 'PRESENTIEL',
    TELECONSULTATION = 'TELECONSULTATION'
}

export enum EvolutionStatus {
    AMELIORATION = 'AMELIORATION',
    STABLE = 'STABLE',
    AGGRAVATION = 'AGGRAVATION'
}

export interface Patient {
    id?: number;
    firstName: string;
    lastName: string;
    phone?: string;
    email?: string;
    gender?: string;
    age?: number;
    birthDate?: string;
    photoUrl?: string;
    status: PatientStatus;
    riskBadges: string[];
    patientId?: string;
    createdAt?: string;
    summary?: {
        chronicDiseases: string[];
        permanentMedications: string[];
        allergies: string[];
    };
    selfDeclaredInfo?: {
        symptoms: string;
        allergies: string;
        medications: string;
    };
}

export interface Consultation {
    id?: number;
    patientId: number;
    date: string;
    reason: string;
    diagnosis: string;
    treatment: string;
    notes?: string;
    nextVisitDate?: string;
    type: ConsultationType;
    evolution: EvolutionStatus;
    medications?: {
        name: string;
        dosage: string;
        startDate: string;
    }[];
}

export interface MedicalFile {
    id?: number;
    patientId: number;
    fileName: string;
    fileUrl: string;
    fileType: string;
    category: string;
    uploadDate: string;
}

export interface Medication {
    id?: number;
    patientId?: number;
    name: string;
    imageUrl?: string;
    period: string;
    timesPerDay: number;
    dosage?: string;
    startDate?: string;
    endDate?: string;
    notes?: string;
    active?: boolean;
    createdAt?: string;
}

