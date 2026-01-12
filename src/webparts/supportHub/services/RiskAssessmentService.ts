import { RiskConfiguration } from "../data/RiskConfiguration";
import { IRiskAssessmentQuestion, RiskLevel } from "../data/models";
export interface IRiskAssessmentResult {
    riskLevel: RiskLevel;
    score: number;
    maxPossibleScore: number;
    answers: Record<string, number>;
}
export class RiskAssessmentService {
    private static instance: RiskAssessmentService;
    private constructor() { }
    public static getInstance(): RiskAssessmentService {
        if (!RiskAssessmentService.instance) {
            RiskAssessmentService.instance = new RiskAssessmentService();
        }
        return RiskAssessmentService.instance;
    }
    public getQuestions(): IRiskAssessmentQuestion[] {
        return RiskConfiguration;
    }
    public calculateRisk(answers: Record<string, number>): IRiskAssessmentResult {
        let totalScore = 0;
        let maxPossibleScore = 0;
        RiskConfiguration.forEach(q => {
            const answerValue = answers[q.id];
            if (answerValue) {
                totalScore += answerValue * q.weight;
            }
            maxPossibleScore += 5 * q.weight;
        });
        const percentage = (totalScore / maxPossibleScore) * 100;
        let riskLevel = RiskLevel.Low;
        if (percentage > 70) {
            riskLevel = RiskLevel.High;
        }
        else if (percentage > 40) {
            riskLevel = RiskLevel.Medium;
        }
        return {
            riskLevel,
            score: totalScore,
            maxPossibleScore,
            answers
        };
    }
}
