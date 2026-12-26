import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormArray } from '@angular/forms';
import { ProgramService, Program, Category } from '../../services/program.service';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
    selector: 'app-program',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './program.component.html',
    styleUrl: './program.component.css'
})
export class ProgramComponent implements OnInit {
    private fb = inject(FormBuilder);
    private programService = inject(ProgramService);
    private authService = inject(AuthService);
    private router = inject(Router);

    logout() {
        this.authService.logout();
        this.router.navigate(['/login']);
    }

    programs: Program[] = [];
    isAddMode = false;
    editingProgramId: number | null = null;
    loading = false;
    errorMessage = '';
    successMessage = '';
    savingCategoryIndex: number | null = null; // Track which category is being saved
    categorySaveMessages: { [key: number]: { message: string, type: 'success' | 'error' } } = {};

    programForm = this.fb.group({
        programName: ['', [Validators.required]],
        active: [true],
        categories: this.fb.array([])
    });

    get categories() {
        return this.programForm.get('categories') as FormArray;
    }

    addCategory(name: string = '', active: boolean = true, id?: number) {
        const categoryGroup = this.fb.group({
            id: [id || null], // Track category ID for delete API
            categoryName: [name, [Validators.required]],
            active: [active]
        });
        this.categories.push(categoryGroup);
    }

    removeCategory(index: number) {
        const categoryControl = this.categories.at(index);
        const categoryId = categoryControl.get('id')?.value;

        // If category is already saved (has ID), call delete API
        if (categoryId) {
            if (!confirm('Are you sure you want to delete this category?')) {
                return;
            }

            this.programService.deleteCategory(categoryId).subscribe({
                next: () => {
                    this.categories.removeAt(index);
                    this.successMessage = 'Category deleted successfully';
                    this.loadPrograms(); // Refresh table
                    setTimeout(() => this.successMessage = '', 3000);
                },
                error: (err) => {
                    this.errorMessage = err.error?.message || 'Failed to delete category';
                    setTimeout(() => this.errorMessage = '', 3000);
                }
            });
        } else {
            // Not saved yet, just remove from form
            this.categories.removeAt(index);
        }
    }

    constructor() {
        this.programForm.get('active')?.valueChanges.subscribe(val => {
            console.log('Real-time checkbox value change:', val);
        });
    }

    ngOnInit() {
        this.loadPrograms();
    }

    loadPrograms() {
        this.loading = true;
        this.errorMessage = '';
        console.log('Loading programs from API...');
        this.programService.getActivePrograms().subscribe({
            next: (data) => {
                console.log('Programs loaded successfully:', data);
                this.programs = data;
                this.loading = false;
            },
            error: (err) => {
                console.error('Error loading programs:', err);
                console.error('Error status:', err.status);
                console.error('Error message:', err.message);
                console.error('Error details:', err.error);
                this.errorMessage = 'Failed to load programs';
                this.loading = false;
            }
        });
    }

    toggleAddMode() {
        this.isAddMode = !this.isAddMode;
        this.editingProgramId = null;
        this.programForm.reset({ active: true });
        this.categories.clear();
        this.errorMessage = '';
        this.successMessage = '';
    }

    onEdit(program: Program) {
        this.isAddMode = true;
        this.editingProgramId = program.id ?? null;
        this.programForm.patchValue({
            programName: program.programName,
            active: !!program.active
        });

        this.categories.clear();
        if (program.categories && program.categories.length > 0) {
            program.categories.forEach(cat => {
                this.addCategory(cat.categoryName, cat.active, cat.id); // Pass ID for tracking
            });
        } else {
            // Add one empty row if no categories exist
            this.addCategory();
        }
    }

    onSubmit() {
        if (this.programForm.invalid) return;

        const formValue = this.programForm.getRawValue();
        const activeControl = this.programForm.get('active');

        console.log('--- SUBMIT DEBUG ---');
        console.log('Raw active control value:', activeControl?.value);

        const programData: Program = {
            programName: formValue.programName || '',
            active: activeControl?.value === true,
            // Only include categories when editing, not when creating
            categories: this.editingProgramId ? (formValue.categories as Category[]) : []
        };

        if (this.editingProgramId) {
            programData.id = this.editingProgramId;
        }

        console.log('Final Prepared Payload:', programData);

        this.loading = true;

        if (this.editingProgramId) {
            this.programService.updateProgram(this.editingProgramId, programData).subscribe({
                next: () => {
                    this.successMessage = 'Program updated successfully';
                    this.loadPrograms(); // Refresh table with latest data
                    this.toggleAddMode();
                },
                error: (err) => {
                    this.errorMessage = err.error?.message || 'Failed to update program';
                    this.loading = false;
                }
            });
        } else {
            this.programService.createProgram(programData).subscribe({
                next: () => {
                    this.successMessage = 'Program created successfully';
                    this.loadPrograms(); // Refresh table with latest data
                    this.toggleAddMode();
                },
                error: (err) => {
                    this.errorMessage = err.error?.message || 'Failed to create program';
                    this.loading = false;
                }
            });
        }
    }

    onDelete(id: number | undefined) {
        if (!id || !confirm('Are you sure you want to delete this program?')) return;

        this.programService.deleteProgram(id).subscribe({
            next: () => {
                this.successMessage = 'Program deleted successfully';
                this.loadPrograms();
            },
            error: () => {
                this.errorMessage = 'Failed to delete program';
            }
        });
    }

    toggleActive() {
        const ctrl = this.programForm.get('active');
        const nextVal = !ctrl?.value;
        ctrl?.setValue(nextVal);
        console.log('Manual Toggle - New Value:', nextVal);
    }

    saveCategory(index: number) {
        if (!this.editingProgramId) {
            this.categorySaveMessages[index] = { message: 'Program must be saved first', type: 'error' };
            return;
        }

        const categoryControl = this.categories.at(index);
        if (categoryControl.invalid) {
            this.categorySaveMessages[index] = { message: 'Category name is required', type: 'error' };
            return;
        }

        const categoryData: Category = {
            categoryName: categoryControl.get('categoryName')?.value || '',
            active: categoryControl.get('active')?.value || false,
            programId: this.editingProgramId // Associate with current program
        };

        this.savingCategoryIndex = index;
        delete this.categorySaveMessages[index]; // Clear previous messages

        console.log('Saving category:', categoryData);

        this.programService.createCategory(categoryData).subscribe({
            next: (savedCategory) => {
                console.log('Category saved successfully:', savedCategory);

                // Store the returned category ID for future delete operations
                categoryControl.get('id')?.setValue(savedCategory.id);

                this.categorySaveMessages[index] = { message: 'Saved!', type: 'success' };
                this.savingCategoryIndex = null;
                this.loadPrograms(); // Refresh table with latest data

                // Auto-clear success message after 3 seconds
                setTimeout(() => {
                    delete this.categorySaveMessages[index];
                }, 3000);
            },
            error: (err) => {
                console.error('Error saving category:', err);
                this.categorySaveMessages[index] = {
                    message: err.error?.message || 'Failed to save category',
                    type: 'error'
                };
                this.savingCategoryIndex = null;
            }
        });
    }
}
