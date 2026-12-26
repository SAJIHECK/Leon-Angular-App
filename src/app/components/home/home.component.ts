import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './home.component.html',
    styleUrl: './home.component.css'
})
export class HomeComponent {
    private authService = inject(AuthService);
    private router = inject(Router);

    logout() {
        this.authService.logout();
        this.router.navigate(['/login']);
    }
    menuItems = [
        { name: 'Home', link: '/home' },
        { name: 'Program', link: '/program' },
        { name: 'Members', link: '/members' },
        { name: 'Finance', link: '/finance' },
        { name: 'Profile', link: '/dashboard' },
        { name: 'About Us', link: '/about' }
    ];

    features = [
        {
            title: 'Upcoming Events',
            desc: 'Lorem ipsum doler sit amet, consectetur adipiscing elit, sed do upcoming events.',
            icon: '📅'
        },
        {
            title: 'Club News',
            desc: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod ol.',
            icon: '📰'
        },
        {
            title: 'Member Directory',
            desc: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, member directory.',
            icon: '👥'
        }
    ];
}
