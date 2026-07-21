import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {

    constructor(private readonly usersService: UsersService) {}

    @UseGuards(JwtAuthGuard)
    @Get("profile")
    profile(){
        return {
            message:"Esti autentificat!"
        };
    }

    // Used by the frontend to populate the "assignee" dropdown on cards.
    @UseGuards(JwtAuthGuard)
    @Get()
    findAll(){
        return this.usersService.findAll();
    }

}