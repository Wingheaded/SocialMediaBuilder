import './MetricCard.css';

interface MetricCardProps {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: string;
    trendDirection?: 'up' | 'down' | 'neutral';
    onClick?: () => void;
    color?: 'blue' | 'green' | 'amber' | 'red';
}

export function MetricCard({
    label,
    value,
    icon,
    trend,
    trendDirection = 'neutral',
    onClick,
    color = 'blue'
}: MetricCardProps) {
    return (
        <div
            className={`metric-card metric-card--${color} ${onClick ? 'metric-card--clickable' : ''}`}
            onClick={onClick}
        >
            <div className="metric-card-header">
                <span className="metric-label">{label}</span>
                <div className="metric-icon">
                    {icon}
                </div>
            </div>
            <div className="metric-value">{value}</div>
            {trend && (
                <div className={`metric-trend metric-trend--${trendDirection}`}>
                    {trend}
                </div>
            )}
        </div>
    );
}
