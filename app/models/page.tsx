import { ModelBrowser } from '@/components/model-browser';
import { ThemeToggle } from '@/components/theme-toggle';

export default function ModelsPage() {
    return (
        <div className="container mx-auto py-8 px-4">
            <div className="flex justify-between items-center mb-6">
                <div></div> {/* Spacer for alignment */}
                <ThemeToggle />
            </div>
            <ModelBrowser />
        </div>
    );
}